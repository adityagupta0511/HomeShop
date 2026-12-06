import {Link} from 'react-router-dom'
import {LoadingPage, SignInRequired, Status} from '@/components/common/Status.jsx'
import {MapPin, Package, Truck} from 'lucide-react'
import {OrderSummary} from '@/components/Orders/OrderSummary.jsx'
import {StoreSettings, TicketUpdate} from '@/components/Admin/StoreTools.jsx'
import {api} from '@/services/api.js'
import {categories} from '@/constants/categories.js'
import {currency, formValues} from '@/utils/format.js'
import {stages} from '@/constants/orders.js'
import {useEffect, useState} from 'react'
import {useOrders} from '@/hooks/useOrders.js'

function CourierLocation({order,onError}) {
  const [sharing,setSharing]=useState(false)
  useEffect(()=>{
    if(!sharing)return
    if(!navigator.geolocation){onError('Location is unavailable on this device.');setSharing(false);return}
    let last=0
    const watch=navigator.geolocation.watchPosition(async position=>{
      if(Date.now()-last<6000)return
      last=Date.now()
      try{
        const {latitude:lat,longitude:lng}=position.coords
        await api('/orders/'+order.id,'PATCH',{location:{lat,lng}})
      }catch(error){onError(error.message);setSharing(false)}
    },error=>{onError(error.message);setSharing(false)},{enableHighAccuracy:true,timeout:15000,maximumAge:5000})
    return()=>navigator.geolocation.clearWatch(watch)
  },[sharing,order.id])
  return <button className="secondary" onClick={()=>setSharing(!sharing)}><MapPin size={17}/>{sharing?'Stop sharing location':'Share live location'}</button>
}

export function Dashboard({shop}) {
  const {user}=shop
  const {orders,loading,error,refresh}=useOrders(user)
  const [admin,setAdmin]=useState(null)
  const [status,setStatus]=useState({})
  const [tab,setTab]=useState('orders')
  const [filter,setFilter]=useState('')
  const [lowStock,setLowStock]=useState(false)
  const [busy,setBusy]=useState(false)
  const isAdmin=user?.role==='admin'
  function refreshAdmin(){return api('/admin').then(setAdmin).catch(error=>setStatus({message:error.message,error:true}))}
  useEffect(()=>{if(isAdmin)refreshAdmin()},[isAdmin])
  if(shop.sessionLoading)return <LoadingPage message="Loading dashboard…"/>
  if(!user)return <SignInRequired next="/dashboard"/>
  if(!isAdmin&&user.role!=='courier')return <main className="wrap page"><h1>Dashboard access required</h1><Link className="button" to="/account">My account</Link></main>
  async function update(path,body,message,isProduct=false){
    setBusy(true)
    try{await api(path,'PATCH',body);await (isProduct?Promise.all([refreshAdmin(),shop.refresh()]):refresh());setStatus({message})}
    catch(error){setStatus({message:error.message,error:true})}
    finally{setBusy(false)}
  }
  const delivered=orders.filter(order=>order.status==='Delivered')
  const units={}
  for(const order of delivered)for(const item of order.items)units[item.name]=(units[item.name]||0)+item.quantity
  return <main className="wrap page"><p className="eyebrow"><Truck size={16}/> HOMESHOP OPERATIONS</p><h1>{isAdmin?'Store dashboard':'Delivery dashboard'}</h1>
    {isAdmin&&<><div className="stats"><div><b>{orders.length}</b><span>Orders</span></div><div><b>{admin?.products.length??'–'}</b><span>Products</span></div><div><b>{admin?.users.filter(user=>user.role==='customer').length??'–'}</b><span>Customers</span></div></div>
    <div className="filters">{['orders','inventory','customers','messages','reports','settings'].map(item=><button key={item} className={tab===item?'selected':''} onClick={()=>setTab(item)}>{item[0].toUpperCase()+item.slice(1)}</button>)}</div></>}
    <Status message={error} error/><Status {...status}/>
    {tab==='orders'&&(loading?<p>Loading orders…</p>:!orders.length?<div className="empty"><Package/><h3>{isAdmin?'No orders yet':'No assigned deliveries'}</h3><p>{isAdmin?'Orders will appear here as customers place them.':'Assigned orders will appear here when they’re ready for delivery.'}</p></div>:orders.map(order=>{
      const stage=stages.indexOf(order.status)
      return <article className="panel order" key={order.id}><OrderSummary order={order}/><p><MapPin size={16}/> {order.address.line}, {order.address.city} {order.address.pin} · {order.address.phone}</p>
      <div className="account-links">
        {isAdmin&&['Confirmed','Packing'].includes(order.status)&&<label>Assigned courier <select value={order.courierId||''} disabled={busy} onChange={event=>update('/orders/'+order.id,{courierId:event.target.value},'Courier assigned.')}><option value="" disabled>Choose a courier</option>{admin?.users.filter(user=>user.role==='courier').map(user=><option key={user.id} value={user.id}>{user.name}</option>)}</select></label>}
        {stage>=0&&stage<stages.length-1&&<button className="button" disabled={busy} onClick={()=>update('/orders/'+order.id,{status:stages[stage+1]},'Order updated.')}>Mark {stages[stage+1].toLowerCase()}</button>}
        {order.method==='cod'&&order.status==='Delivered'&&order.paymentStatus!=='paid'&&<button type="button" className="secondary" disabled={busy} onClick={()=>{
          if(window.confirm('Confirm that cash was received for this order.'))update('/orders/'+order.id,{cashCollected:true},'Cash collection recorded.')
        }}>Record cash collection</button>}
        {!isAdmin&&order.status==='Out for delivery'&&<CourierLocation order={order} onError={message=>setStatus({message,error:true})}/>}
      </div></article>
    }))}
    {tab==='inventory'&&<section className="panel form"><h2>Inventory</h2><CreateProduct products={admin?.products||[]} refresh={async()=>{await Promise.all([refreshAdmin(),shop.refresh()]);setStatus({message:'Product added.'})}}/><label className="radio"><input type="checkbox" checked={lowStock} onChange={event=>setLowStock(event.target.checked)}/> Low stock (5 or fewer)</label><label>Find a product<input value={filter} onChange={event=>setFilter(event.target.value)}/></label>{admin?.products.filter(product=>(!lowStock||product.stock<=5&&!product.archived)&&product.name.toLowerCase().includes(filter.toLowerCase())).map(product=><form className="inventory-row" key={product.id} onSubmit={event=>{
      event.preventDefault();const values=formValues(event)
      update('/admin/products/'+product.id,{price:Number(values.price),stock:Number(values.stock),archived:values.archived==='on'},product.name+' saved.',true)
    }}><b>{product.name}</b><label>Price<input type="number" name="price" min="1" defaultValue={product.price} required/></label><label>Stock<input type="number" name="stock" min="0" defaultValue={product.stock} required/></label><div><label className="archive"><input type="checkbox" name="archived" defaultChecked={product.archived}/> Archived</label><button className="secondary" disabled={busy}>Save</button></div></form>)}</section>}
    {tab==='customers'&&<section className="panel"><h2>Customers</h2>{admin?.users.filter(user=>user.role==='customer').map(user=><p key={user.id}><b>{user.name}</b> · {user.email}</p>)}</section>}
    {tab==='messages'&&<section className="panel"><h2>Contact messages</h2>{admin?.messages.length?admin.messages.map(message=><article key={message.id} className="order ticket"><b>{message.name} · {message.email}</b><p>{message.topic||'Support'} {message.orderId&&'· Order #'+message.orderId.slice(0,8).toUpperCase()}</p><p>{message.message}</p><TicketUpdate ticket={message} onSaved={refreshAdmin}/></article>):<p>No messages yet.</p>}</section>}
    {tab==='settings'&&<StoreSettings/>}
    {tab==='reports'&&<section className="panel form"><h2>Fulfilled sales</h2><p>{delivered.length} delivered orders · {currency(delivered.reduce((sum,order)=>sum+order.total,0))} in delivered order totals</p><h3>Product performance</h3>{Object.entries(units).sort((a,b)=>b[1]-a[1]).map(([name,quantity])=><div className="summary-line" key={name}><span>{name}</span><b>{quantity} units</b></div>)}{!delivered.length&&<p className="muted">Reports appear after the first delivered order.</p>}</section>}

  </main>
}

function CreateProduct({products,refresh}) {
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  return <details className="new-product"><summary>Add a product</summary><form className="form" onSubmit={async event=>{
    event.preventDefault()
    const form=event.currentTarget
    const values=formValues(event)
    setBusy(true);setError('')
    try{
      await api('/admin/products','POST',{...values,price:Number(values.price),stock:Number(values.stock)})
      form.reset()
      await refresh()
    }catch(error){setError(error.message)}
    finally{setBusy(false)}
  }}><div className="field-grid">
    <label>Name<input name="name" minLength={2} maxLength={120} required/></label>
    <label>Pack size<input name="unit" placeholder="500 g" maxLength={35} required/></label>
    <label>Category<select name="category">{categories.map(item=><option key={item.name}>{item.name}</option>)}</select></label>
    <label>Catalog image<select name="image">{products.map(item=><option key={item.id} value={item.image}>{item.name}</option>)}</select></label>
    <label>Price (₹)<input name="price" type="number" min="1" max="100000" required/></label>
    <label>Stock<input name="stock" type="number" min="0" max="100000" required/></label>
  </div><Status message={error} error/><button className="button" disabled={busy}>Create product</button></form></details>
}
