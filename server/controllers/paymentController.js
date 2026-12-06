import {amountPaise,confirmPayment,gateway,orderView,paymentMatches,preparePayment,validSignature} from '../services/paymentService.js'
import {fail} from '../utils/httpError.js'
import {razorpay} from '../config/environment.js'
import {requireUser} from '../middleware/session.js'
import {z} from 'zod'

export function createPaymentController({store}) {
  const mode=()=>process.env.RAZORPAY_KEY_ID?.startsWith('rzp_live_')?'live':'test'
  const matchingMode=order=>!order.paymentMode||order.paymentMode===mode()
  async function authorized(req,allowAdmin=false) {
    const state=await store.read()
    const user=requireUser(state,req)
    const order=state.orders[req.params.id]
    if(!order||order.method==='cod'||!razorpay||!matchingMode(order)||(order.userId!==user.id&&!(allowAdmin&&user.role==='admin')))fail(404,'Payment order not found.')
    return order
  }

  const verifyPayment=async(req,res)=>{
    const input=z.object({razorpay_order_id:z.string(),razorpay_payment_id:z.string().regex(/^pay_[a-zA-Z0-9]+$/),razorpay_signature:z.string()}).parse(req.body)
    const order=await authorized(req)
    if(!order.gatewayId||order.gatewayId!==input.razorpay_order_id)fail(404,'Payment order not found.')
    if(!validSignature(order.gatewayId+'|'+input.razorpay_payment_id,input.razorpay_signature,process.env.RAZORPAY_KEY_SECRET))fail(400,'Payment signature is invalid.')
    if(order.paymentId===input.razorpay_payment_id)return res.json(orderView(order))
    const payment=await gateway('payments/'+input.razorpay_payment_id)
    if(payment.id!==input.razorpay_payment_id)fail(409,'Payment identity does not match.')
    res.json(orderView(await confirmPayment(store,order.id,payment)))
  }

  const getPendingPayment=async(req,res)=>{
    const order=await authorized(req)
    if(order.status!=='Awaiting payment'||!order.gatewayId)fail(404,'Pending payment not found.')
    res.json({...orderView(order),keyId:process.env.RAZORPAY_KEY_ID})
  }

  const retryPayment=async(req,res)=>{
    const order=await authorized(req)
    if(order.status!=='Awaiting payment')return res.json(orderView(order))
    res.json({...orderView(await preparePayment(store,order)),keyId:process.env.RAZORPAY_KEY_ID})
  }

  const reconcilePayment=async(req,res)=>{
    const order=await authorized(req,true)
    if(order.status!=='Awaiting payment')return res.json(orderView(order))
    if(!order.gatewayId)fail(409,'Resume checkout to recover the Razorpay order.')
    const payments=await gateway('orders/'+order.gatewayId+'/payments')
    const payment=payments.items?.find(item=>paymentMatches(order,item)&&item.status==='captured')
    if(!payment)fail(409,'No captured payment was found for this order.')
    res.json(orderView(await confirmPayment(store,order.id,payment)))
  }

  const webhook=async(req,res)=>{
    const secret=process.env.RAZORPAY_WEBHOOK_SECRET
    if(!razorpay||!secret)fail(503,'Razorpay webhooks are unavailable.')
    if(!Buffer.isBuffer(req.body)||!validSignature(req.body,req.get('X-Razorpay-Signature'),secret))fail(400,'Webhook signature is invalid.')
    let payload
    try {payload=JSON.parse(req.body)} catch {fail(400,'Invalid webhook JSON.')}
    const event=payload?.event
    if(!['payment.captured','order.paid','payment.failed','refund.processed'].includes(event))return res.sendStatus(204)
    const state=await store.read()
    if(event==='refund.processed'){
      const refund=payload.payload?.refund?.entity
      if(!/^rfnd_[a-zA-Z0-9]+$/.test(refund?.id||'')||refund.status!=='processed'||refund.currency!=='INR'||!Number.isSafeInteger(refund.amount)||refund.amount<=0)fail(400,'Invalid refund details.')
      const order=Object.values(state.orders).find(item=>item.method!=='cod'&&item.paymentId===refund.payment_id&&matchingMode(item))
      if(order)await store.update(db=>{
        const current=db.orders[order.id]
        current.processedRefunds??={}
        if(current.processedRefunds[refund.id])return
        const refunded=(current.refundedAmountPaise||0)+refund.amount
        if(refunded>amountPaise(current))fail(409,'Refund exceeds the captured amount.')
        current.processedRefunds[refund.id]=refund.amount
        current.refundedAmountPaise=refunded
        current.refundStatus=refunded===amountPaise(current)?'Refunded':'Partially refunded'
      })
      return res.sendStatus(204)
    }
    const entity=payload.payload?.payment?.entity
    const gatewayId=entity?.order_id||payload.payload?.order?.entity?.id
    const order=Object.values(state.orders).find(item=>item.gatewayId&&item.gatewayId===gatewayId&&matchingMode(item))
    if(!order)return res.sendStatus(204)
    if(event==='payment.failed'){
      if(!paymentMatches(order,entity)||entity.status!=='failed')fail(409,'Failed payment does not match.')
      const at=Number(payload.created_at)||0
      await store.update(db=>{
        const current=db.orders[order.id]
        if(!current.paymentId&&current.status==='Awaiting payment'&&at>(current.lastFailureAt??-1)){
          current.lastFailureAt=at
          current.paymentStatus='failed'
        }
      })
    }else if(!order.paymentId||order.paymentId!==entity?.id){
      if(entity&&!paymentMatches(order,entity))fail(409,'Payment does not match.')
      const payment=entity?await gateway('payments/'+entity.id):
        (await gateway('orders/'+order.gatewayId+'/payments')).items?.find(item=>paymentMatches(order,item)&&item.status==='captured')
      if(entity&&payment?.id!==entity.id)fail(409,'Payment identity does not match.')
      await confirmPayment(store,order.id,payment)
    }
    res.sendStatus(204)
  }

  return {verifyPayment,getPendingPayment,retryPayment,reconcilePayment,webhook}
}
