import {ArrowLeft, Download, LifeBuoy, ShoppingCart} from 'lucide-react'
import {useCallback,useEffect,useRef,useState} from 'react'
import {Link,useParams} from 'react-router-dom'
import {Modal} from '@/components/common/Modal.jsx'
import {LoadingPage,SignInRequired,Status} from '@/components/common/Status.jsx'
import {Thumbnail,date,method,number,payment,PendingPayment} from '@/components/Orders/OrderPresentation.jsx'
import {stages} from '@/constants/orders.js'
import {api} from '@/services/api.js'
import {currency} from '@/utils/format.js'
import '@/styles/order-history.css'

const money=value=>Number.isFinite(value)?currency(value):'Unavailable'

export function OrderDetails({shop}) {
  const {orderId}=useParams()
  if(shop.sessionLoading)return <LoadingPage message="Loading order…"/>
  if(!shop.user)return <SignInRequired next={'/orders/'+orderId}/>
  return <Order key={shop.user.id+':'+orderId} shop={shop} id={orderId}/>
}

function Order({shop,id}) {
  const path='/orders/'+encodeURIComponent(id)
  const [order,setOrder]=useState(null)
  const [loading,setLoading]=useState(true)
  const [issue,setIssue]=useState('')
  const [feedback,setFeedback]=useState({})
  const [dialog,setDialog]=useState(false)
  const [busy,setBusy]=useState(false)
  const lock=useRef(false)
  const refresh=useCallback(async()=>{
    try{setOrder(await api(path));setIssue('')}
    catch(error){setIssue(error.message)}
    finally{setLoading(false)}
  },[path])
  useEffect(()=>{refresh()},[refresh])
  const close=useCallback(()=>{if(!lock.current)setDialog(false)},[])
  async function action(task) {
    if(lock.current)return
    lock.current=true
    setBusy(true);setFeedback({})
    try{setFeedback({message:await task()})}
    catch(error){setFeedback({message:error.message,error:true})}
    finally{lock.current=false;setBusy(false)}
  }
  if(loading)return <LoadingPage message="Loading order…"/>
  const address=order?.address||{}
  const terminal=['Cancelled','Failed'].includes(order?.status)
  const steps=terminal?[...stages,order.status]:stages
  const notes=order?.instructions||order?.notes||address.instructions
  return <main className="wrap page history-page">
    <Link className="text-link" to="/orders"><ArrowLeft size={17}/> My orders</Link>
    <Status message={issue} error/>
    {!order?<button className="secondary" onClick={refresh}>Try again</button>:<>
      <header className="history-row history-title"><div><h1>Order #{number(order)}</h1><p>Placed {date(order.createdAt,true)}</p><small>Order ID {order.id}</small></div><span className="history-badge" data-state={order.status}>{order.status}</span></header>
      {!dialog&&<Status {...feedback}/>}
      <div className="history-details">
        <div className="history-stack">
          <section className="history-card"><h2>Delivery progress</h2>
            {order.status==='Awaiting payment'&&<p>Delivery starts after payment is confirmed.</p>}
            <ol className="history-timeline">{steps.map(stage=>{
              const entry=order.history?.find(event=>event.status===stage)
              return <li key={stage} data-complete={Boolean(entry)||stage===order.status} aria-current={stage===order.status?'step':undefined}><strong>{stage}</strong>{entry?.date&&<small>{date(entry.date,true)}</small>}</li>
            })}</ol>
            {!terminal&&order.status!=='Delivered'&&<p className="history-estimate">Estimated delivery · {date(order.expectedDeliveryAt,true)}</p>}
            {order.location&&<div className="tracking"><p>Courier location shared {date(order.location.at,true)}</p>
              {shop.config.mapsKey&&<iframe title="Courier location" loading="lazy" src={'https://www.google.com/maps/embed/v1/view?key='+encodeURIComponent(shop.config.mapsKey)+'&center='+order.location.lat+','+order.location.lng+'&zoom=15'}/>}
              <a className="text-link" target="_blank" rel="noreferrer" href={'https://www.google.com/maps/search/?api=1&query='+order.location.lat+','+order.location.lng}>Open courier location in Google Maps</a></div>}
          </section>
          <section className="history-card"><h2>Items purchased</h2><ul className="history-items">{order.items.map(item=><li key={item.id}><Thumbnail item={item}/><span><strong>{item.name}</strong><small>{item.quantity} × {money(item.price)} {item.unit&&'· '+item.unit}</small></span><strong>{money(item.quantity*item.price)}</strong></li>)}</ul></section>
          <section className="history-card"><h2>Order actions</h2><div className="history-actions">
            {order.status!=='Awaiting payment'&&<button className="button" disabled={busy} onClick={()=>action(async()=>{
              const catalog=await shop.refresh()
              if(!catalog)throw new Error('Current prices could not be checked. Try again.')
              const changed=order.items.filter(line=>catalog.some(product=>product.id===line.id&&product.price!==line.price))
              const result=await shop.addBatch(order.items,{notify:false})
              if(!result?.added)throw new Error('These products are currently unavailable.')
              return result.added+' items added at current prices.'+(result.missed?' '+result.missed+' unavailable.':'')+(changed.length?' Prices changed for '+changed.map(item=>item.name).join(', ')+'.':'')
            })}><ShoppingCart size={17}/> Reorder</button>}
            {!terminal&&order.status!=='Awaiting payment'&&<button className="secondary" disabled={busy} onClick={()=>action(async()=>{
              const response=await fetch('/api'+path+'/invoice')
              if(!response.ok)throw new Error('Invoice download failed. Try again.')
              const url=URL.createObjectURL(await response.blob())
              const link=document.createElement('a')
              link.href=url;link.download='homeshop-'+id+'.pdf'
              document.body.append(link);link.click();link.remove()
              window.setTimeout(()=>URL.revokeObjectURL(url),1000)
              return 'Invoice downloaded.'
            })}><Download size={17}/> Download invoice</button>}
            <Link className="secondary" to={'/contact?order='+id}><LifeBuoy size={17}/> Get order help</Link>
            {order.canCancel&&<button className="secondary history-danger" disabled={busy} onClick={()=>{setFeedback({});setDialog(true)}}>Cancel order</button>}
          </div></section>
        </div>
        <aside className="history-stack" aria-label="Order summary">
          <section className="history-card"><h2>Order total</h2><dl className="history-totals">
            {Object.entries({'Subtotal':money(order.subtotal),'Discount':order.discount>0?'−'+money(order.discount):money(order.discount),'Delivery fee':order.delivery===0?'Free':money(order.delivery),'Tax':Number.isFinite(order.tax)?money(order.tax):'No separate tax recorded','Grand total':money(order.total)}).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl><h3>Payment</h3><p>{method(order)} · {payment(order)}</p>
          {order.refundedAmountPaise>0&&<p>Processed refund {money(order.refundedAmountPaise/100)}</p>}
          {order.refundRequest&&<p><Link to={'/contact#ticket-'+order.refundRequest.id}>Refund request</Link> · {order.refundRequest.status}</p>}
          {order.status==='Awaiting payment'&&shop.config.razorpay&&<PendingPayment order={order} user={shop.user} refresh={async()=>{await Promise.all([refresh(),shop.reloadBasket()])}}/>}
          </section>
          <section className="history-card"><h2>Delivery address</h2><address>{[address.name,address.line,[address.city,address.state,address.pin].filter(Boolean).join(', '),address.phone,address.email].filter(Boolean).map((value,index)=><div key={index}>{value}</div>)}</address>
            {notes&&<><h3>Delivery instructions</h3><p>{notes}</p></>}
          </section>
        </aside>
      </div>
    </>}
    {dialog&&<Modal title="Cancel this order?" close={close}><p>Cancel order #{number(order)} and stop its delivery?</p><Status {...feedback}/><div className="history-actions"><button className="secondary" disabled={busy} onClick={close}>Keep order</button><button className="button" disabled={busy} onClick={()=>action(async()=>{
      const updated=await api(path+'/cancel','POST',{})
      setOrder({...order,...updated,canCancel:false});setDialog(false)
      await Promise.allSettled([shop.refresh(),shop.loadShopping(),refresh()])
      return 'Order cancelled.'
    })}>Confirm cancellation</button></div></Modal>}
  </main>
}
