import {Bell, Check} from 'lucide-react'
import {Link} from 'react-router-dom'
import {api} from '@/services/api.js'
import {useState} from 'react'

export function Notifications({shop}) {
  const [error,setError]=useState('')
  const entries=shop.shopping.notifications||[]
  async function mark(ids) {
    try{await api('/notifications/read','POST',{ids});await shop.loadShopping()}
    catch(error){setError(error.message)}
  }
  if(!shop.user)return <div className="form"><p>Sign in to see updates on your orders.</p><Link className="button" to="/login">Sign in</Link></div>
  return <div className="notification-list">
    {entries.some(item=>!item.read)&&<button className="secondary" onClick={()=>mark(entries.filter(item=>!item.read).map(item=>item.id))}><Check size={16}/> Mark all as read</button>}
    {(error||shop.shoppingError)&&<p className="error" role="alert">{error||shop.shoppingError}</p>}
    {!entries.length&&<p className="muted">Order updates will appear here.</p>}
    {entries.map(item=><div className="notification" key={item.id}><Bell size={17}/><div><Link to={item.ticketId?'/contact#ticket-'+item.ticketId:item.account?'/account':'/orders#order-'+item.orderId}><b>{item.title}</b></Link><p>{new Date(item.at).toLocaleString('en-IN')}</p></div>
      {!item.read&&<button className="text-link" onClick={()=>mark([item.id])}>Mark read</button>}</div>)}
  </div>
}
