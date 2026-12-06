import {amountPaise,orderView} from '../services/paymentService.js'
import {invoice} from '../services/invoiceService.js'
import {fail} from '../utils/httpError.js'
import {orderInput} from '../validators/order.js'
import {submitOrder} from '../services/orderService.js'
import {requireUser} from '../middleware/session.js'
import {z} from 'zod'

export function createOrderController({store}) {
  const stages = ['Confirmed','Packing','Out for delivery','Delivered']

  function orderFor(state,id,user) {
    const order=state.orders[id]
    if(!order||order.userId!==user.id)fail(404,'Order not found.')
    return order
  }

  const owned=async req=>{
    const state=await store.read()
    return [state,requireUser(state,req)]
  }

  const date=()=>new Date().toISOString()

  const placeOrder = async(req,res)=>{
    const input = orderInput.parse(req.body)
    const state = await store.read()
    const user = requireUser(state,req)
    const order=await submitOrder(store,user,input)
    res.status(201).json({...orderView(order),keyId:order.status==='Awaiting payment'?process.env.RAZORPAY_KEY_ID:undefined})
  }

  const listOrders = async(req,res)=>{
    const state = await store.read()
    const user = requireUser(state,req)
    const orders = Object.values(state.orders).filter(order=>user.role==='admin'||order.userId===user.id||order.courierId===user.id)
    res.json(orders.sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).map(order=>({...orderView(order),location:order.status==='Out for delivery'?state.locations[order.id]:undefined})))
  }

  const canCancel=order=>!order.courierId&&(
    order.status==='Confirmed'&&(order.method==='cod'||order.refundedAmountPaise===amountPaise(order))||
    order.status==='Awaiting payment'&&!order.gatewayId&&!order.gatewayAttemptAt
  )

  const getOrder=async(req,res)=>{
    const [state,user]=await owned(req)
    const order=orderFor(state,req.params.id,user)
    const refund=state.messages?.findLast(ticket=>ticket.orderId===order.id&&ticket.userId===user.id&&ticket.topic==='Refund')
    res.json({...orderView(order),canCancel:canCancel(order),refundRequest:refund&&{id:refund.id,status:refund.status},
      location:order.status==='Out for delivery'?state.locations[order.id]:undefined})
  }

  const updateDelivery = async(req,res)=>{
    const input = z.object({status:z.enum(stages).optional(),courierId:z.string().uuid().optional(),cashCollected:z.literal(true).optional(),location:z.object({lat:z.number().min(-90).max(90),lng:z.number().min(-180).max(180)}).optional()}).parse(req.body)
    res.json(await store.update(state=>{
      const user = requireUser(state,req,['admin','courier'])
      const order = state.orders[req.params.id]
      if (!order || (user.role==='courier' && order.courierId!==user.id)) fail(404,'Order not found.')
      if (input.courierId) {
        if (user.role!=='admin'||state.users[input.courierId]?.role!=='courier') fail(403,'Assignment is not permitted.')
        if (!['Confirmed','Packing'].includes(order.status)) fail(409,'Assignment is closed for this order.')
        order.courierId = input.courierId
        order.assignedAt ??= new Date().toISOString()
      }
      if (input.status) {
        if (stages.indexOf(order.status)<0||stages.indexOf(input.status)!==stages.indexOf(order.status)+1) fail(409,'Order cannot move to that status.')
        order.status = input.status
        order.history=[...(order.history||[]),{status:input.status,date:date()}]
      }
      if(input.cashCollected){
        if(order.method!=='cod'||order.status!=='Delivered')fail(409,'Cash collection can only be recorded for a delivered COD order.')
        if(order.paymentStatus!=='paid'){
          order.paymentStatus='paid'
          order.paidAt=date()
          order.cashCollectedBy=user.id
        }
      }
      if (input.location) {
        if (user.role!=='courier'||order.status!=='Out for delivery') fail(403,'Location sharing is restricted to active deliveries.')
        state.locations[order.id] = {...input.location,at:new Date().toISOString()}
      }
      return order
    }))
  }

  const cancelOrder = async(req,res)=>{
    res.json(await store.update(state=>{
      const user=requireUser(state,req)
      const order=orderFor(state,req.params.id,user)
      if(order.status==='Cancelled')return order
      if(!canCancel(order))fail(409,'This order can no longer be cancelled online. Contact support.')
      order.status='Cancelled'
      order.history=[...(order.history||[]),{status:'Cancelled',date:date()}]
      for(const item of order.items){
        const product=state.products.find(product=>product.id===item.id)
        if(product)product.stock+=item.quantity
      }
      return order
    }))
  }

  const downloadInvoice = async(req,res)=>{
    const [state,user]=await owned(req)
    const order=orderFor(state,req.params.id,user)
    if(order.status==='Cancelled'||order.status==='Awaiting payment')fail(409,'An invoice is unavailable for this order.')
    res.attachment('homeshop-'+order.id+'.pdf').type('application/pdf')
    invoice(res,orderView(order))
  }

  return { placeOrder, listOrders, getOrder, updateDelivery, cancelOrder, downloadInvoice }
}
