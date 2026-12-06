import {ArrowRight, Eye, EyeOff} from 'lucide-react'
import {Link, useLocation, useNavigate} from 'react-router-dom'
import {AuthLayout} from '@/layouts/AuthLayout.jsx'
import {Status} from '@/components/common/Status.jsx'
import {api} from '@/services/api.js'
import {formValues} from '@/utils/format.js'
import {useState} from 'react'

export function Auth({register,onSignIn,config}) {
  const nav=useNavigate()
  const {state,search}=useLocation()
  const authError=new URLSearchParams(search).get('authError')
  const [show,setShow]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function submit(event) {
    event.preventDefault()
    const values=formValues(event)
    if(register&&values.password!==values.confirm){setError('Passwords do not match.');return}
    setError('');setBusy(true)
    try {
      const account=await api(register?'/register':'/login','POST',values)
      await onSignIn(account)
      nav(state?.next||(account.role==='customer'?'/account':'/dashboard'),{replace:true})
    }catch(error){setError(error.message)}
    finally{setBusy(false)}
  }
  return <AuthLayout title={register?'Create your account':'Welcome back'} description={register?'Start shopping with HomeShop.':'Sign in to your HomeShop account.'}>
    <form className="form" onSubmit={submit}>
      {register&&<label>Full name<input name="name" autoComplete="name" required minLength={2}/></label>}
      <label>Email address<input type="email" name="email" autoComplete="email" required/></label>
      {register&&<label>Mobile number<input type="tel" name="phone" autoComplete="tel" required minLength={9}/></label>}
      <div className="form-field"><label htmlFor="auth-password">Password</label><div className="password"><input id="auth-password" name="password" type={show?'text':'password'} minLength={8} required autoComplete={register?'new-password':'current-password'}/><button type="button" className="icon" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>{register&&<small>Use at least 8 characters.</small>}</div>
      {register&&<label>Confirm password<input type={show?'text':'password'} name="confirm" autoComplete="new-password" required minLength={8}/></label>}
      <Status message={error||(authError==='account'?'This email already has a HomeShop password. Sign in with your password.':authError?'Google sign-in could not be completed.':'')} error/>
      {config.emailEnabled&&!register&&<Link className="text-link" to="/forgot-password">Forgot password?</Link>}
      <button className="button full" disabled={busy}>{busy?'Please wait…':register?'Create account':'Sign in'} <ArrowRight size={18}/></button>
    </form>
    {config.google&&<a href="/api/auth/google" className="secondary full google-button">Continue with Google</a>}
    <p className="auth-switch">{register?'Already have an account?':'New to HomeShop?'} <Link to={register?'/login':'/register'} state={state}>{register?'Sign in':'Create an account'}</Link></p>
  </AuthLayout>
}

export function EmailAction({mode,config}) {
  const {search}=useLocation()
  const [status,setStatus]=useState({})
  const [busy,setBusy]=useState(false)
  const token=new URLSearchParams(search).get('token')
  const titles={forgot:'Reset your password',reset:'Choose a new password',verify:'Verify your email'}
  const paths={forgot:'/forgot-password',reset:'/reset-password',verify:'/verify-email'}
  const success={forgot:'If this email has an account, check your inbox for a reset link.',reset:'Your password was updated. Sign in with your new password.',verify:'Your email is verified.'}
  if(mode==='forgot'&&!config.emailEnabled)return <main className="wrap page narrow"><h1>Password recovery</h1><div className="panel form"><p>Password reset emails are unavailable right now.</p><Link className="button" to="/contact">Contact support</Link><Link className="text-link" to="/login">Back to sign in</Link></div></main>
  return <main className="wrap page narrow"><h1>{titles[mode]}</h1><form className="form panel" onSubmit={async event=>{
    event.preventDefault()
    const body=formValues(event)
    if(mode!=='forgot')body.token=token
    setBusy(true);setStatus({})
    try{await api(paths[mode],'POST',body);setStatus({message:success[mode]})}
    catch(error){setStatus({message:error.message,error:true})}
    finally{setBusy(false)}
  }}>
    {mode==='forgot'&&<label>Email address<input type="email" name="email" autoComplete="email" required/></label>}
    {mode==='reset'&&<label>New password<input type="password" name="password" autoComplete="new-password" minLength={8} required/></label>}
    <Status {...status}/>
    <button className="button" disabled={busy||Boolean(status.message&&!status.error)}>{busy?'Please wait…':mode==='forgot'?'Send reset link':mode==='verify'?'Verify email':'Update password'}</button>
    <Link className="text-link" to="/login">Back to sign in</Link>
  </form></main>
}
