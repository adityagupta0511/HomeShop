import {createHmac, timingSafeEqual} from 'node:crypto'
import {consumeCart} from './cartService.js'
import {serviceability} from './deliveryService.js'
import {fail} from '../utils/httpError.js'

export const amountPaise=order=>Math.round(order.total*100)
export const validSignature=(body,signature,secret)=>typeof signature==='string'&&/^[a-f\d]{64}$/i.test(signature)&&timingSafeEqual(
  createHmac('sha256',secret).update(body).digest(),Buffer.from(signature,'hex'))

export function orderView(order) {
  const {fingerprint,gatewayAttemptAt,processedRefunds,lastFailureAt,cashCollectedBy,...publicOrder}=order
  return {...publicOrder,paymentStatus:order.paymentStatus||(order.method!=='cod'&&order.paymentId?'paid':'pending')}
}

export async function gateway(path,method='GET',body) {
  let response
  try {
    response=await fetch('https://api.razorpay.com/v1/'+path,{
      method,signal:AbortSignal.timeout(12000),
      headers:{Authorization:'Basic '+Buffer.from(process.env.RAZORPAY_KEY_ID+':'+process.env.RAZORPAY_KEY_SECRET).toString('base64'),'Content-Type':'application/json'},
      body:body && JSON.stringify(body)
    })
  } catch {fail(502,'Payment setup could not be confirmed. Check My orders before retrying.')}
  if (!response.ok) fail(502,'The payment provider could not complete the request.')
  return response.json()
}

export async function preparePayment(store,order) {
  if(order.gatewayId||order.status!=='Awaiting payment')return order
  const mode=process.env.RAZORPAY_KEY_ID.startsWith('rzp_live_')?'live':'test'
  const claim=await store.update(db=>{
    const current=db.orders[order.id]
    if(current.gatewayId||current.status!=='Awaiting payment')return {current}
    if(current.paymentMode&&current.paymentMode!==mode)fail(409,'This payment belongs to a different Razorpay mode.')
    if(current.gatewayAttemptAt){
      if(Date.now()-current.gatewayAttemptAt<15000)fail(409,'Payment setup is in progress. Try again shortly.')
      return {recover:true}
    }
    current.gatewayAttemptAt=Date.now()
    current.paymentMode=mode
    return {recover:false}
  })
  if(claim.current)return claim.current
  const external=claim.recover
    ? (await gateway('orders?receipt='+encodeURIComponent(order.id))).items?.find(item=>item.receipt===order.id)
    : await gateway('orders','POST',{amount:amountPaise(order),currency:'INR',receipt:order.id})
  if(!external)fail(409,'Razorpay has no matching order yet. Contact support before starting another payment.')
  if(!/^order_[a-zA-Z0-9]+$/.test(external.id)||external.amount!==amountPaise(order)||external.currency!=='INR'||external.receipt!==order.id){
    fail(409,'Razorpay order does not match this checkout.')
  }
  return store.update(db=>{
    const current=db.orders[order.id]
    if(current.gatewayId&&current.gatewayId!==external.id)fail(409,'A different Razorpay order is already linked.')
    current.gatewayId=external.id
    return current
  })
}

export function paymentMatches(order,payment) {
  return /^pay_[a-zA-Z0-9]+$/.test(payment?.id||'')&&payment.order_id===order.gatewayId&&
    payment.amount===amountPaise(order)&&payment.currency==='INR'
}

export function confirmPayment(store,orderId,payment) {
  return store.update(db=>{
    const current = db.orders[orderId]
    if(!paymentMatches(current,payment)||payment.status!=='captured'||payment.captured===false)fail(409,'A matching captured payment was not found.')
    if(current.paymentId===payment.id)return current
    if(current.status!=='Awaiting payment'||current.paymentId)fail(409,'This order cannot accept another payment.')
    current.paymentId=payment.id
    current.paymentStatus='paid'
    current.paidAt=new Date().toISOString()
    current.status='Confirmed'
    const zone=serviceability(db,current.address?.pin)
    if(zone.etaMinutes>0)current.expectedDeliveryAt=new Date(Date.parse(current.paidAt)+zone.etaMinutes*60000).toISOString()
    consumeCart(db,current)
    current.history=[...(current.history||[]),{status:'Confirmed',date:current.paidAt}]
    return current
  })
}
