import {randomBytes} from 'node:crypto'
import {mailer,origin} from '../config/environment.js'
import {hash} from '../utils/hash.js'

export async function sendAccountLink(store,user,purpose) {
  const token = randomBytes(32).toString('hex')
  await store.update(state=>{
    const current = state.users[user.id]
    current[purpose] = {hash:hash(token),expires:Date.now()+30*60*1000}
  })
  const reset = purpose==='resetToken'
  const link = origin+(reset?'/reset-password':'/verify-email')+'?token='+token
  await mailer.sendMail({from:process.env.MAIL_FROM,to:user.email,
    subject:reset?'Reset your HomeShop password':'Verify your HomeShop email',
    text:(reset?'Reset your password: ':'Verify your email address: ')+link+'\nThis link expires in 30 minutes.'})
}
