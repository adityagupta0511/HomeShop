import {ArrowRight} from 'lucide-react'
import {Link, useLocation} from 'react-router-dom'
import {Status} from '@/components/common/Status.jsx'
import {api} from '@/services/api.js'
import {formValues} from '@/utils/format.js'
import {useEffect, useState} from 'react'
import {useOrders} from '@/hooks/useOrders.js'

export function Contact({shop}) {
  const {search,hash}=useLocation()
  const {orders}=useOrders(shop.user)
  const selected=new URLSearchParams(search).get('order')||''
  const tickets=shop.shopping.tickets
  useEffect(()=>{
    if(hash&&tickets?.length)document.getElementById(hash.slice(1))?.scrollIntoView()
  },[hash,tickets?.length])
  const [status,setStatus]=useState({})
  const [busy,setBusy]=useState(false)
  return <main className="wrap page"><div className="two-col support-layout"><div><p className="eyebrow">CUSTOMER SUPPORT</p><h1>How can we help?</h1><p className="muted">Send us a message about your order, your account, or anything else you need help with.</p><Link className="text-link" to="/orders">Find an order <ArrowRight size={17}/></Link></div>
    <form className="panel form" onSubmit={async event=>{
      event.preventDefault()
      const form=event.currentTarget
      setBusy(true);setStatus({})
      try{
        const values=formValues(event)
        const ticket=await api('/contact','POST',{...values,orderId:values.orderId||undefined})
        form.reset();setStatus({message:'Support request '+ticket.id.slice(0,8).toUpperCase()+' submitted.'})
        await shop.loadShopping()
      }
      catch(error){setStatus({message:error.message,error:true})}
      finally{setBusy(false)}
    }}><h2>Send a message</h2><label>Name<input name="name" defaultValue={shop.user?.name} required minLength={2}/></label><label>Email<input type="email" name="email" defaultValue={shop.user?.email} required/></label>
      <label>Topic<select name="topic">{['Order','Delivery','Payment','Refund','Other'].map(topic=><option key={topic}>{topic}</option>)}</select></label>
      {shop.user&&<label>Related order<select key={orders.length} name="orderId" defaultValue={selected}><option value="">No order selected</option>{orders.map(order=><option key={order.id} value={order.id}>#{order.id.slice(0,8).toUpperCase()} · {order.status}</option>)}</select></label>}<label>Message<textarea name="message" rows={5} required minLength={10} maxLength={2000}/></label><Status {...status}/><button className="button" disabled={busy}>{busy?'Sending…':'Send message'}</button></form></div>
    {shop.user&&<section className="home-section"><h2>Support request history</h2>{shop.shopping.tickets?.length?shop.shopping.tickets.map(ticket=><article className="panel order" id={'ticket-'+ticket.id} key={ticket.id}><h3>{ticket.topic||'Support'} · #{ticket.id.slice(0,8).toUpperCase()}</h3><p className="muted">{ticket.status||'Open'} · {new Date(ticket.at).toLocaleDateString('en-IN')}</p><p>{ticket.message}</p>{ticket.reply&&<p><b>HomeShop support</b> {ticket.reply}</p>}</article>):<p className="muted">No support requests yet.</p>}</section>}
  </main>
}
