import {Package} from 'lucide-react'
import {useState} from 'react'
import {Status} from '@/components/common/Status.jsx'
import {api} from '@/services/api.js'
import {loadRazorpay, openPayment} from '@/services/payments.js'

export const number=order=>order.id.slice(0,8).toUpperCase()
export const method=order=>({cod:'Cash on delivery',online:'Razorpay',upi:'UPI'}[order.method]||'Unavailable')
export const payment=order=>order.refundStatus||({paid:'Paid',failed:'Failed',pending:'Pending'}[order.paymentStatus]||(order.paymentId?'Paid':'Pending'))
export function date(value,time=false) {
  const parsed=new Date(value)
  return value&&Number.isFinite(parsed.getTime())?new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',...(time&&{timeStyle:'short'})}).format(parsed):'Unavailable'
}
export function Thumbnail({item}) {
  const [broken,setBroken]=useState(false)
  return <span className="history-thumb">{item.image&&!broken?<img src={item.image} alt="" loading="lazy" onError={()=>setBroken(true)}/>:<Package size={20} aria-hidden="true"/>}</span>
}
export function PendingPayment({order,user,refresh}) {
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const path='/orders/'+order.id
  async function action(resume) {
    setBusy(true);setError('')
    try{
      if(resume){
        const Razorpay=await loadRazorpay()
        await openPayment(Razorpay,await api(path+'/payment/retry','POST',{}),user,setError)
      }else await api(path+'/reconcile','POST',{})
      await refresh()
    }catch(error){setError(error.message)}
    finally{setBusy(false)}
  }
  return <><Status message={error} error/><div className="account-links"><button className="button" disabled={busy} onClick={()=>action(true)}>Resume payment</button><button className="secondary" disabled={busy} onClick={()=>action(false)}>Check payment status</button></div></>
}
