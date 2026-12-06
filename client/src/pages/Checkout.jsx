import {AddressFields} from '@/components/Checkout/AddressFields.jsx'
import {ArrowRight, Check, MapPin, Wallet} from 'lucide-react'
import {Link, useNavigate} from 'react-router-dom'
import {LoadingPage, SignInRequired, Status} from '@/components/common/Status.jsx'
import {api} from '@/services/api.js'
import {currency, formValues} from '@/utils/format.js'
import {loadRazorpay, openPayment} from '@/services/payments.js'
import {useEffect, useRef, useState} from 'react'

export function Checkout({shop}) {
  const nav=useNavigate()
  const [selected,setSelected]=useState(null)
  const selectedId=selected??(shop.user?.addresses.some(address=>address.id===shop.delivery?.id)?shop.delivery.id:'')
  const [coupon,setCoupon]=useState('')
  const [couponInput,setCouponInput]=useState('')
  const [couponError,setCouponError]=useState('')
  const [method,setMethod]=useState('cod')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const request=useRef()
  const {user,items,subtotal}=shop
  const [quote,setQuote]=useState(null)
  const [quoteError,setQuoteError]=useState('')
  const [quoting,setQuoting]=useState(false)
  const lineKey=JSON.stringify(items.map(({id,quantity,price})=>({id,quantity,price})))
  const quoteSnapshot=useRef(lineKey)
  quoteSnapshot.current=lineKey
  async function checkQuote(code) {
    return api('/cart/quote','POST',{items:JSON.parse(lineKey),coupon:code})
  }
  useEffect(()=>{
    if(!user||lineKey==='[]')return
    let active=true
    setQuote(null);setCoupon('');setQuoteError('')
    checkQuote('').then(result=>{if(active)setQuote(result)}).catch(error=>{if(active)setQuoteError(error.message)})
    return()=>{active=false}
  },[user?.id,lineKey])
  const delivery=quote?.delivery??(subtotal>=499?0:29)
  const discount=quote?.discount||0
  if(shop.loading||shop.sessionLoading)return <LoadingPage message="Loading checkout…"/>
  if(!items.length)return <main className="wrap page narrow"><h1>Your basket is empty</h1><Link className="button" to="/products">Shop groceries</Link></main>
  if(!user)return <SignInRequired next="/checkout"/>
  async function applyCoupon(code=couponInput.trim().toUpperCase()) {
    if(quoting)return
    setQuoting(true);setCouponError('')
    try{
      const result=await checkQuote(code)
      if(quoteSnapshot.current===lineKey){setQuote(result);setCoupon(code);setCouponInput(code)}
    }catch(error){setCouponError(error.message)}
    finally{setQuoting(false)}
  }
  const saved=user.addresses.find(item=>item.id===selectedId)
  async function finish() {
    await shop.reloadBasket()
    await shop.refresh().catch(()=>{})
    shop.notice('Order placed successfully.')
    nav('/orders?placed=1')
  }
  async function submit(event) {
    event.preventDefault()
    if(busy)return
    const values=formValues(event)
    const payload={items:items.map(({id,quantity})=>({id,quantity})),address:saved||values,coupon:discount?coupon:'',method}
    const fingerprint=JSON.stringify(payload)
    if(request.current?.fingerprint!==fingerprint)request.current={fingerprint,id:crypto.randomUUID()}
    setBusy(true);setError('')
    try{
      const Razorpay=method!=='cod'?await loadRazorpay():null
      const order=await api('/orders','POST',{...payload,requestId:request.current.id})
      if(!Razorpay||order.status!=='Awaiting payment'){await finish();return}
      await openPayment(Razorpay,order,user,setError)
      await finish()
    }catch(error){setError(error.message)}
    finally{setBusy(false)}
  }
  return <main className="wrap page"><div className="crumb"><Link to="/cart">Cart</Link> / Checkout</div><h1>Checkout</h1><form className="checkout two-col" onSubmit={submit}>
    <div className="checkout-sections">
      <section className="panel form"><h2><MapPin size={21}/> Delivery address</h2>{user.addresses.length>0&&<label>Use a saved address<select value={selectedId} onChange={event=>setSelected(event.target.value)}><option value="">Enter a new address</option>{user.addresses.map(item=><option value={item.id} key={item.id}>{item.line}, {item.city}</option>)}</select></label>}
        {saved?<p className="selected-address"><b>{saved.name}</b><br/>{saved.line}, {saved.city} {saved.pin}<br/>{saved.phone}</p>:<AddressFields value={{name:user.name,phone:user.phone,city:shop.delivery?.city,pin:shop.delivery?.pin,line:shop.delivery?.line}}/>}
      </section>
      <section className="panel form"><h2><Wallet size={21}/> Payment</h2><label className="radio"><input type="radio" checked={method==='cod'} name="payment" onChange={()=>setMethod('cod')}/> Cash on delivery</label>
        {shop.config.razorpay?<><label className="radio"><input type="radio" checked={method==='upi'} name="payment" onChange={()=>setMethod('upi')}/> UPI via Razorpay</label><label className="radio"><input type="radio" checked={method==='online'} name="payment" onChange={()=>setMethod('online')}/> Razorpay online payment</label></>:<p className="muted">Online payment is currently unavailable. You can use cash on delivery.</p>}
      </section>
    </div>
    <section className="panel form summary"><h2>Order summary</h2>
      <details className="order-review"><summary>View {items.reduce((sum,item)=>sum+item.quantity,0)} items</summary><div className="order-review-items">{items.map(item=><div className="summary-line" key={item.id}><span>{item.name} × {item.quantity}</span><b>{currency(item.price*item.quantity)}</b></div>)}</div></details>
      <div className="coupon-field"><label htmlFor="coupon">Coupon code</label><div><input id="coupon" value={couponInput} onChange={event=>{setCouponInput(event.target.value);setCouponError('')}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();applyCoupon()}}} placeholder="Enter code" maxLength={32}/>
        <button type="button" className="secondary" disabled={!couponInput.trim()||quoting} onClick={()=>applyCoupon()}>Apply</button></div>
        <Status message={couponError} error/>
        {discount>0&&<div className="coupon-applied"><span><Check size={15}/> {coupon} applied</span><button type="button" className="text-link" onClick={()=>applyCoupon('')}>Remove</button></div>}
      </div>
      {quote?.coupons?.length>0&&<div className="coupon-options" aria-label="Available coupons">{quote.coupons.map(offer=><button type="button" className="secondary" key={offer.code} disabled={quoting||offer.code===coupon} onClick={()=>applyCoupon(offer.code)}><b>{offer.code}</b><span>{offer.percent}% off up to {currency(offer.maximum)} · min. {currency(offer.minimum)}{offer.expires?' · ends '+new Date(offer.expires).toLocaleDateString('en-IN'):''}</span></button>)}</div>}
      <Status message={quoteError} error/>
      <div className="summary-line"><span>Subtotal</span><b>{currency(subtotal)}</b></div>
      <div className="summary-line"><span>Delivery</span><b>{delivery?currency(delivery):'Free'}</b></div>
      {discount>0&&<div className="summary-line"><span>Discount</span><b>−{currency(discount)}</b></div>}
      <div className="basket-total"><span>Total</span><strong>{currency(subtotal+delivery-discount)}</strong></div>
      <Status message={error} error/>
      <button className="button full" disabled={busy||quoting||Boolean(quoteError)}>{busy?'Processing…':method!=='cod'?'Pay securely':'Place order'} <ArrowRight size={18}/></button>
    </section>
  </form></main>
}
