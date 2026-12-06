import {createSession, createUser, derive, sessionCookie} from '../services/authService.js'
import {email, password, phone} from '../validators/account.js'
import {fail} from '../utils/httpError.js'
import {google, googleRedirect, mailer} from '../config/environment.js'
import {hash} from '../utils/hash.js'
import {createHash, randomBytes, randomUUID, timingSafeEqual} from 'node:crypto'
import {requireUser, sessionId} from '../middleware/session.js'
import {sendAccountLink} from '../services/emailService.js'
import {z} from 'zod'

export function createAuthController({store}) {
  const register = async(req,res)=>{
    const input = z.object({name:z.string().trim().min(2).max(100),email,phone,password}).parse(req.body)
    await createSession(store,res,await createUser(store,input))
  }

  const login = async(req,res)=>{
    const input = z.object({email,password}).parse(req.body)
    const user = Object.values((await store.read()).users).find(user=>user.email===input.email)
    const key = await derive(input.password,user?.salt || 'invalid-user-salt',64)
    if (!user?.key || !timingSafeEqual(key,Buffer.from(user.key,'hex'))) fail(401,'Email or password is incorrect.')
    await createSession(store,res,user)
  }

  const startGoogleSignIn = (_req,res)=>{
    if (!google) return res.redirect('/login?authError=unavailable')
    const state = randomBytes(24).toString('hex')
    const verifier = randomBytes(32).toString('base64url')
    const challenge = createHash('sha256').update(verifier).digest('base64url')
    res.cookie('homeshop_oauth',state+'.'+verifier,{...sessionCookie,maxAge:10*60*1000})
    const query = new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID,redirect_uri:googleRedirect,
      response_type:'code',scope:'openid email profile',state,code_challenge:challenge,code_challenge_method:'S256'})
    res.redirect('https://accounts.google.com/o/oauth2/v2/auth?'+query)
  }

  const finishGoogleSignIn = async(req,res)=>{
    const redirect = reason => res.redirect('/login?authError='+reason)
    const cookie = req.headers.cookie?.match(/(?:^|;\s*)homeshop_oauth=([a-f0-9]+)\.([\w-]+)(?:;|$)/)
    res.clearCookie('homeshop_oauth',sessionCookie)
    if (!google||!cookie||req.query.state!==cookie[1]||typeof req.query.code!=='string') return redirect('google')
    try {
      const response = await fetch('https://oauth2.googleapis.com/token',{method:'POST',signal:AbortSignal.timeout(10000),
        body:new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID,client_secret:process.env.GOOGLE_CLIENT_SECRET,
          code:req.query.code,code_verifier:cookie[2],redirect_uri:googleRedirect,grant_type:'authorization_code'})})
      if (!response.ok) return redirect('google')
      const {access_token} = await response.json()
      const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo',{signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+access_token}})
      if (!profileResponse.ok) return redirect('google')
      const profile = z.object({sub:z.string().min(1),email,email_verified:z.literal(true),name:z.string().min(1).max(100)}).parse(await profileResponse.json())
      const user = await store.update(state=>{
        const accounts = Object.values(state.users)
        const linked = accounts.find(user=>user.googleSubject===profile.sub)
        if (linked) return linked
        if (accounts.some(user=>user.email===profile.email)) return null
        const user = {id:randomUUID(),name:profile.name,email:profile.email,verified:true,phone:'',role:'customer',googleSubject:profile.sub,favorites:[],addresses:[]}
        state.users[user.id] = user
        return user
      })
      if (!user) return redirect('account')
      await createSession(store,res,user,'/account')
    } catch {
      redirect('google')
    }
  }

  const requestPasswordReset = async(req,res)=>{
    if (!mailer) fail(503,'Password recovery is unavailable.')
    const input = z.object({email}).parse(req.body)
    const user = Object.values((await store.read()).users).find(user=>user.email===input.email && user.key)
    if (user) {
      sendAccountLink(store,user,'resetToken').catch(()=>console.error('Could not send a password recovery email.'))
    }
    res.json({ok:true})
  }

  const resetPassword = async(req,res)=>{
    const input = z.object({token:z.string().regex(/^[a-f0-9]{64}$/),password}).parse(req.body)
    const tokenHash = hash(input.token)
    const salt = randomBytes(16).toString('hex')
    const key = (await derive(input.password,salt,64)).toString('hex')
    await store.update(state=>{
      const user = Object.values(state.users).find(user=>user.resetToken?.hash===tokenHash && user.resetToken.expires>Date.now())
      if (!user) fail(400,'This password reset link is invalid or expired.')
      Object.assign(user,{salt,key})
      delete user.resetToken
      for (const [id,session] of Object.entries(state.sessions)) {
        if (session.userId===user.id) delete state.sessions[id]
      }
    })
    res.clearCookie('homeshop',sessionCookie).json({ok:true})
  }

  const requestEmailVerification = async(req,res)=>{
    if (!mailer) fail(503,'Email verification is unavailable.')
    const user = requireUser(await store.read(),req)
    if (!user.verified) await sendAccountLink(store,user,'verifyToken')
    res.json({ok:true})
  }

  const verifyEmail = async(req,res)=>{
    const tokenHash = hash(z.object({token:z.string().regex(/^[a-f0-9]{64}$/)}).parse(req.body).token)
    await store.update(state=>{
      const user = Object.values(state.users).find(user=>user.verifyToken?.hash===tokenHash && user.verifyToken.expires>Date.now())
      if (!user) fail(400,'This verification link is invalid or expired.')
      user.verified = true
      user.verifiedAt ??= new Date().toISOString()
      delete user.verifyToken
    })
    res.json({ok:true})
  }

  const logout = async(req,res)=>{
    await store.update(state=>{delete state.sessions[sessionId(req)]})
    res.clearCookie('homeshop',sessionCookie).json({ok:true})
  }

  return { register, login, startGoogleSignIn, finishGoogleSignIn, requestPasswordReset, resetPassword, requestEmailVerification, verifyEmail, logout }
}
