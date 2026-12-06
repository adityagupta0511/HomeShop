import {createHash} from 'node:crypto'
import {consumeCart} from './cartService.js'
import {razorpay} from '../config/environment.js'
import {basketTotals} from './pricingService.js'
import {preparePayment} from './paymentService.js'
import {serviceability} from './deliveryService.js'
import {fail} from '../utils/httpError.js'

export async function submitOrder(store,user,input) {
  if (input.method!=='cod'&&!razorpay) fail(503,'Online payment is currently unavailable.')
  const id = input.requestId
  const fingerprint=createHash('sha256').update(JSON.stringify(input)).digest('hex')
  function prepare(db) {
    const previous = db.orders[id]
    if (previous) {
      if (previous.userId!==user.id) fail(409,'Request ID already exists.')
      if(previous.fingerprint&&previous.fingerprint!==fingerprint)fail(409,'Request ID was already used for another checkout.')
      return previous
    }
    const pending=Object.values(db.orders).find(order=>order.userId===user.id&&order.status==='Awaiting payment')
    const sameBasket=pending&&pending.items.length===input.items.length&&input.items.every(
      line=>pending.items.some(item=>item.id===line.id&&item.quantity===line.quantity)
    )
    if(pending&&(input.method!=='cod'||sameBasket))fail(409,'Review the pending payment in My orders first.')
    if (new Set(input.items.map(x=>x.id)).size!==input.items.length) fail(400,'Duplicate products in cart.')
    const items = input.items.map(({id,quantity})=>{
      const item = db.products.find(product=>product.id===id)
      if (!item||item.archived||item.stock<quantity) fail(409,'A product in your cart is no longer available in that quantity.')
      return {id,quantity,name:item.name,price:item.price,image:item.image,unit:item.unit}
    })
    const zone=serviceability(db,input.address.pin)
    if(zone.status==='unavailable')fail(400,'Delivery is unavailable for this PIN code.')
    const pricing = basketTotals(db,items,input.coupon)
    if (input.coupon && !pricing.discount) fail(400,'That coupon is invalid or your cart does not meet its requirements.')
    const date = new Date().toISOString()
    const status = input.method==='cod'?'Confirmed':'Awaiting payment'
    return {id,userId:user.id,items,...pricing,address:input.address,createdAt:date,status,history:[{status,date}],method:input.method,paymentStatus:'pending',fingerprint,courierId:null,...(status==='Confirmed'&&zone.etaMinutes>0&&{expectedDeliveryAt:new Date(Date.parse(date)+zone.etaMinutes*60000).toISOString()})}
  }
  const order = await store.update(db=>{
    const current = prepare(db)
    if(db.orders[id])return current
    for (const item of current.items) db.products.find(product=>product.id===item.id).stock-=item.quantity
    db.orders[id] = current
    if(current.method==='cod')consumeCart(db,current)
    return current
  })
  return order.status==='Awaiting payment'?preparePayment(store,order):order
}
