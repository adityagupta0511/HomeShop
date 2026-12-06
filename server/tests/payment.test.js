import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHmac, randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {mongoFixture} from './mongoFixture.js'

test('Razorpay order verifies signature and captured amount before confirmation', async t=>{
  process.env.NODE_ENV='test'
  process.env.RAZORPAY_KEY_ID='rzp_test_fixture'
  process.env.RAZORPAY_KEY_SECRET='fixture-signing-secret'
  process.env.RAZORPAY_WEBHOOK_SECRET='fixture-webhook-secret'
  const {createApp}=await import('../app.js')
  const {loadCatalog}=await import('../services/catalogService.js')
  const products=await loadCatalog()
  const {store,cleanup}=await mongoFixture(products)
  const server=createApp({store,products}).listen(0,'127.0.0.1')
  t.after(async()=>{
    await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()))
    await cleanup()
  })
  await once(server,'listening')
  const base='http://127.0.0.1:'+server.address().port
  const realFetch=globalThis.fetch
  const gatewayOrder='order_fixture'
  const paymentId='pay_fixture'
  let amount
  let captured=false
  let adjustment=0
  let createCalls=0
  t.mock.method(globalThis,'fetch',async(url,config)=>{
    if(url==='https://api.razorpay.com/v1/orders'){
      createCalls++
      assert.equal(config.method,'POST')
      const input=JSON.parse(config.body)
      assert.equal(input.currency,'INR')
      amount=input.amount
      return Response.json({id:gatewayOrder,amount,currency:'INR',receipt:input.receipt})
    }
    if(url==='https://api.razorpay.com/v1/payments/'+paymentId){
      return Response.json({id:paymentId,order_id:gatewayOrder,amount:amount+adjustment,currency:'INR',status:captured?'captured':'authorized'})
    }
    assert(new URL(url).origin===base,'Unexpected outbound payment request')
    return realFetch(url,config)
  })
  async function post(path,body,cookie) {
    const headers={'Content-Type':'application/json'}
    if(cookie)headers.Cookie=cookie
    return fetch(base+'/api'+path,{method:'POST',headers,body:JSON.stringify(body)})
  }
  const customer={name:'Payment Tester',email:'payment@example.test',phone:'9876543210',password:'fixture-password-123'}
  const registration=await post('/register',customer)
  assert.equal(registration.status,200)
  const cookie=registration.headers.get('set-cookie').split(';')[0]
  const address={name:customer.name,phone:customer.phone,line:'10 Market Road',city:'New Delhi',pin:'110001'}
  async function basket(){
    const result=await post('/cart/session',{items:[],favorites:[]},cookie)
    assert.equal(result.status,200)
    return (await result.json()).cart
  }
  await post('/cart/session',{items:[{id:28,quantity:2}],favorites:[]},cookie)
  assert.deepEqual(await basket(),{28:2})
  const orderInput={items:[{id:28,quantity:2}],address,requestId:randomUUID(),method:'upi'}
  const results=await Promise.all([post('/orders',orderInput,cookie),post('/orders',orderInput,cookie)])
  const orderResponse=results.find(result=>result.status===201)
  assert.ok(orderResponse)
  assert.equal(createCalls,1)
  assert.equal(orderResponse.status,201)
  const order=await orderResponse.json()
  assert.equal(order.status,'Awaiting payment')
  assert.deepEqual(await basket(),{28:2})
  assert.equal(order.gatewayId,gatewayOrder)
  assert.equal(amount,order.total*100)
  const path='/orders/'+order.id+'/payment'
  const proof={razorpay_order_id:gatewayOrder,razorpay_payment_id:paymentId}
  assert.equal((await post(path,{...proof,razorpay_signature:'0'.repeat(64)},cookie)).status,400)
  const signature=createHmac('sha256',process.env.RAZORPAY_KEY_SECRET).update(gatewayOrder+'|'+paymentId).digest('hex')
  assert.equal((await post(path,{...proof,razorpay_signature:signature},cookie)).status,409)
  captured=true
  adjustment=1
  assert.equal((await post(path,{...proof,razorpay_signature:signature},cookie)).status,409)
  adjustment=0
  async function webhook(event,key,entity,valid=true){
    const body=JSON.stringify({event,created_at:42,payload:{[key]:{entity}}})
    const signature=createHmac('sha256',process.env.RAZORPAY_WEBHOOK_SECRET).update(body).digest('hex')
    return realFetch(base+'/api/webhooks/razorpay',{method:'POST',body,headers:{'Content-Type':'application/json','X-Razorpay-Signature':valid?signature:'bad'}})
  }
  const payment={id:paymentId,order_id:gatewayOrder,amount,currency:'INR',status:'captured'}
  const failure={...payment,id:'pay_failed',status:'failed'}
  assert.equal((await webhook('payment.failed','payment',failure,false)).status,400)
  assert.equal((await webhook('payment.failed','payment',failure)).status,204)
  assert.equal((await store.read()).orders[order.id].paymentStatus,'failed')
  assert.equal((await post('/orders/'+order.id+'/payment/retry',{},cookie)).status,200)
  const confirmation=await post(path,{...proof,razorpay_signature:signature},cookie)
  assert.equal(confirmation.status,200)
  assert.equal((await confirmation.json()).status,'Confirmed')
  assert.deepEqual(await basket(),{})
  assert.equal((await webhook('payment.captured','payment',payment)).status,204)
  assert.equal((await webhook('payment.failed','payment',failure)).status,204)
  assert.equal((await store.read()).orders[order.id].history.filter(event=>event.status==='Confirmed').length,1)
  assert.equal((await post('/orders/'+order.id+'/cancel',{},cookie)).status,409)
  const refund={id:'rfnd_fixture',payment_id:paymentId,currency:'INR',status:'processed',amount}
  assert.equal((await webhook('refund.processed','refund',refund)).status,204)
  assert.equal((await webhook('refund.processed','refund',refund)).status,204)
  assert.equal((await store.read()).orders[order.id].refundedAmountPaise,amount)
  assert.equal((await post('/orders/'+order.id+'/cancel',{},cookie)).status,200)
})
