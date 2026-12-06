import {ArrowRight, Package, Search} from 'lucide-react'
import {Link, useLocation} from 'react-router-dom'
import {LoadingPage, SignInRequired, Status} from '@/components/common/Status.jsx'
import {Thumbnail,date,method,number,payment,PendingPayment} from '@/components/Orders/OrderPresentation.jsx'
import {currency} from '@/utils/format.js'
import {useEffect,useState} from 'react'
import {useOrders} from '@/hooks/useOrders.js'
import '@/styles/order-history.css'

const filters=['All','Active','Delivered','Cancelled']
const active=['Awaiting payment','Confirmed','Packing','Out for delivery']

export function Orders({shop}) {
  const {orders,loading,error,refresh}=useOrders(shop.user)
  const {hash,search}=useLocation()
  const [query,setQuery]=useState('')
  const [filter,setFilter]=useState('All')
  useEffect(()=>{
    if(hash&&orders.length)document.getElementById(hash.slice(1))?.scrollIntoView()
  },[hash,orders.length])
  if(shop.sessionLoading)return <LoadingPage message="Loading your orders…"/>
  if(!shop.user)return <SignInRequired next="/orders"/>
  const term=query.trim().replace(/^#/,'').toLowerCase()
  const visible=orders.filter(order=>(filter==='All'||(filter==='Active'?active.includes(order.status):order.status===filter))&&
    (!term||order.id.toLowerCase().includes(term)||order.items.some(item=>item.name?.toLowerCase().includes(term))))
  return <main className="wrap page history-page">
    <h1>My orders</h1><p className="muted">Track deliveries, find invoices, and shop past orders again.</p>
    {new URLSearchParams(search).get('placed')==='1'&&<Status message="Order placed."/>}
    <div className="history-toolbar"><div role="group" aria-label="Order status">{filters.map(value=><button type="button" key={value} aria-pressed={value===filter} onClick={()=>setFilter(value)}>{value}</button>)}</div>
      <label><Search size={18} aria-hidden="true"/><input type="search" placeholder="Search order ID or product" aria-label="Search by order ID or product name" value={query} onChange={event=>setQuery(event.target.value)}/></label>
    </div>
    <Status message={error} error/>{error&&<button className="secondary" onClick={refresh}>Try again</button>}
    {loading?<div className="skeleton page-skeleton" role="status" aria-label="Loading orders"/>:!visible.length&&!error?<div className="empty"><Package/><h2>{orders.length?'No matching orders':'No orders yet'}</h2>{orders.length?<button className="secondary" onClick={()=>{setQuery('');setFilter('All')}}>Clear filters</button>:<Link className="button" to="/products">Shop groceries</Link>}</div>:<div className="history-stack">
      {visible.map(order=><article className="history-card" id={'order-'+order.id} key={order.id}>
        <header className="history-row"><div><h2>Order #{number(order)}</h2><p>{date(order.createdAt)}</p></div><span className="history-badge" data-state={order.status}>{order.status}</span></header>
        <div className="history-card-grid">
          <div><ul className="history-previews">{order.items.slice(0,3).map(item=><li key={item.id}><Thumbnail item={item}/><span>{item.name} × {item.quantity}</span></li>)}</ul><small>{order.items.reduce((count,item)=>count+item.quantity,0)} items total</small></div>
          <div><strong>{currency(order.total)}</strong><p>{method(order)} · {payment(order)}</p>{active.includes(order.status)&&order.expectedDeliveryAt&&<small>Estimated {date(order.expectedDeliveryAt,true)}</small>}</div>
          <Link className="secondary" to={'/orders/'+order.id}>View details <ArrowRight size={16}/></Link>
        </div>
        {order.status==='Awaiting payment'&&shop.config.razorpay&&<PendingPayment order={order} user={shop.user} refresh={async()=>{await Promise.all([refresh(),shop.reloadBasket()])}}/>}
      </article>)}
    </div>}
  </main>
}
