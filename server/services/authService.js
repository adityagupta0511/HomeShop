import {randomBytes, randomUUID, scrypt} from 'node:crypto'
import {promisify} from 'node:util'
import {secure} from '../config/environment.js'
import {fail} from '../utils/httpError.js'
import {hash} from '../utils/hash.js'
import {userView} from '../utils/accountView.js'
import {email,password} from '../validators/account.js'

export const derive = promisify(scrypt)
const days = 7 * 24 * 60 * 60 * 1000
export const sessionCookie = {httpOnly: true, sameSite: 'lax', secure, path: '/'}

export async function createSession(store,res,user,redirect) {
  const token = randomBytes(32).toString('hex')
  await store.update(state=>{
    for (const [key,session] of Object.entries(state.sessions)) {
      if (session.expires <= Date.now()) delete state.sessions[key]
    }
    state.sessions[hash(token)] = {userId:user.id,expires:Date.now()+days}
  })
  res.cookie('homeshop',token,{...sessionCookie,maxAge:days})
  if (redirect) res.redirect(303,redirect)
  else res.json(userView(user))
}
export async function createUser(store,data,role='customer') {
  const salt = randomBytes(16).toString('hex')
  const key = (await derive(data.password,salt,64)).toString('hex')
  return store.update(state=>{
    if (Object.values(state.users).some(user=>user.email===data.email)) fail(409,'An account already uses that email.')
    const {name,email,phone} = data
    const user = {id:randomUUID(),name,email,phone,role,salt,key,favorites:[],addresses:[]}
    state.users[user.id] = user
    return user
  })
}
export async function seedStaffAccounts(store) {
  for (const [role,prefix] of [['admin','ADMIN'],['courier','COURIER']]) {
    const accountEmail = process.env[prefix+'_EMAIL']?.trim().toLowerCase()
    const accountPassword = process.env[prefix+'_PASSWORD']
    if (accountEmail && accountPassword) {
      const state = await store.read()
      if (!Object.values(state.users).some(user=>user.email===accountEmail)) {
        await createUser(store,{name:role==='admin'?'Store Admin':'Delivery Partner',email:email.parse(accountEmail),password:password.parse(accountPassword),phone:''},role)
      }
    }
  }
}
