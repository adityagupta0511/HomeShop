import {after,before,test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {join} from 'node:path'
import {chromium} from '@playwright/test'
import {mongoFixture} from './mongoFixture.js'

let base,server,database
const accounts={
  admin:{email:'admin@example.test',password:'shop-admin-123'},
  courier:{email:'courier@example.test',password:'shop-courier-123'}
}
const customer={name:'Asha Sharma',phone:'9876543210',email:'asha@example.test',password:'shop-customer-123'}
const address={name:customer.name,phone:customer.phone,line:'10 Market Road',city:'New Delhi',pin:'110001'}
async function request(path,method='GET',body,cookie) {
  const headers={...(body===undefined?{}:{'Content-Type':'application/json'}),...(cookie?{Cookie:cookie}:{})}
  const result=await fetch(base+'/api'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)})
  return {status:result.status,data:await result.json(),cookie:result.headers.get('set-cookie')?.split(';')[0]}
}
before(async()=>{
  process.env.NODE_ENV='test'
  process.env.SECURE_COOKIE='0'
  process.env.RAZORPAY_KEY_ID=''
  process.env.RAZORPAY_KEY_SECRET=''
  process.env.ADMIN_EMAIL=accounts.admin.email
  process.env.ADMIN_PASSWORD=accounts.admin.password
  process.env.COURIER_EMAIL=accounts.courier.email
  process.env.COURIER_PASSWORD=accounts.courier.password
  const {createApp}=await import('../app.js')
  const {loadCatalog}=await import('../services/catalogService.js')
  const {seedStaffAccounts}=await import('../services/authService.js')
  const products=await loadCatalog()
  database=await mongoFixture(products)
  await seedStaffAccounts(database.store)
  server=createApp({store:database.store,products}).listen(0,'127.0.0.1')
  await once(server,'listening')
  base='http://127.0.0.1:'+server.address().port
})
after(async()=>{
  if(server)await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()))
  await database?.cleanup()
})
test('registration, favorites, inventory, idempotent checkout and assigned-courier tracking',async()=>{
  const catalog=await request('/products')
  assert.equal(catalog.data.length,109)
  const item=catalog.data.find(item=>item.id===28)
  const account=await request('/register','POST',{...customer,role:'admin'})
  assert.equal(account.data.role,'customer')
  assert.equal(await request('/admin','GET',undefined,account.cookie).then(r=>r.status),403)
  assert.equal(await request('/login','POST',{email:customer.email,password:'wrong-password'}).then(r=>r.status),401)
  assert.deepEqual((await request('/favorites','PUT',[item.id,-1],account.cookie)).data.favorites,[item.id])
  assert.equal((await request('/addresses','POST',address,account.cookie)).data.addresses.length,1)
  const guest=await request('/cart/session','POST',{items:[],favorites:[]})
  assert.equal(guest.status,200)
  assert.deepEqual((await request('/cart','PATCH',{owner:null,changes:[{id:item.id,change:2}]},guest.cookie)).data.cart,{[item.id]:2})
  const isolated=await request('/cart/session','POST',{items:[],favorites:[]})
  assert.deepEqual(isolated.data.cart,{})
  const cookies=account.cookie+'; '+guest.cookie
  const merged=await request('/cart/session','POST',{items:[],favorites:[]},cookies)
  assert.deepEqual(merged.data.cart,{[item.id]:2})
  assert.equal((await request('/cart','PATCH',{owner:null,changes:[{id:item.id,change:1}]},cookies)).status,409)
  const {openStore}=await import('../models/store.js')
  const reopened=await openStore(catalog.data,database.config)
  try{
    const state=await reopened.read()
    assert.deepEqual(state.users[account.data.id].cart,{[item.id]:2})
    assert.deepEqual(state.users[account.data.id].favorites,[item.id])
  }finally{await reopened.close()}
  const order={items:[{id:item.id,quantity:2,price:1}],address,coupon:'',method:'cod',requestId:crypto.randomUUID()}
  const [first,retry]=await Promise.all([request('/orders','POST',order,account.cookie),request('/orders','POST',order,account.cookie)])
  assert.equal(first.status,201)
  assert.equal(first.data.id,retry.data.id)
  assert.equal(first.data.subtotal,item.price*2)
  assert.equal((await request('/products')).data.find(product=>product.id===item.id).stock,item.stock-2)
  assert.deepEqual((await request('/cart/session','POST',{items:[],favorites:[]},cookies)).data.cart,{})
  const orderPath='/orders/'+first.data.id
  const own=await request(orderPath,'GET',undefined,account.cookie)
  assert.equal(own.data.paymentStatus,'pending')
  assert.equal(own.data.items[0].price,item.price)
  assert.equal((await request(orderPath)).status,401)
  const receipt=await fetch(base+'/api'+orderPath+'/invoice',{headers:{Cookie:account.cookie}})
  assert.match(receipt.headers.get('content-type'),/application\/pdf/)
  assert.equal(Buffer.from(await receipt.arrayBuffer()).subarray(0,5).toString(),'%PDF-')
  const admin=await request('/login','POST',accounts.admin)
  const courier=await request('/login','POST',accounts.courier)
  assert.equal((await request('/orders','GET',undefined,courier.cookie)).data.length,0)
  assert.equal((await request(orderPath,'PATCH',{status:'Packing'},courier.cookie)).status,404)
  assert.equal((await request(orderPath,'PATCH',{courierId:courier.data.id},admin.cookie)).status,200)
  assert.equal((await request(orderPath,'PATCH',{status:'Delivered'},courier.cookie)).status,409)
  for(const status of ['Packing','Out for delivery']){
    assert.equal((await request(orderPath,'PATCH',{status},courier.cookie)).status,200)
  }
  assert.equal((await request(orderPath,'PATCH',{location:{lat:28.62,lng:77.21}},courier.cookie)).status,200)
  assert.equal((await request('/orders','GET',undefined,account.cookie)).data[0].location.lat,28.62)
  assert.equal((await request(orderPath,'PATCH',{status:'Delivered'},courier.cookie)).status,200)
  assert.equal((await request('/orders','GET',undefined,account.cookie)).data[0].location,undefined)
  assert.equal((await request(orderPath,'GET',undefined,account.cookie)).data.paymentStatus,'pending')
  assert.equal((await request(orderPath,'PATCH',{cashCollected:true},account.cookie)).status,403)
  assert.equal((await request(orderPath,'PATCH',{cashCollected:true},courier.cookie)).status,200)
  assert.equal((await request(orderPath,'GET',undefined,account.cookie)).data.paymentStatus,'paid')
  assert.equal((await request('/contact','POST',{name:customer.name,email:customer.email,message:'Please confirm delivery availability.'})).status,201)
  assert.equal((await request('/admin','GET',undefined,admin.cookie)).data.messages.length,1)
  const newProduct={name:'Mini Avocado Pack',unit:'2 pieces',category:'Fruit',image:item.image,price:80,stock:25}
  assert.equal((await request('/admin/products','POST',newProduct,account.cookie)).status,403)
  const created=await request('/admin/products','POST',newProduct,admin.cookie)
  assert.equal(created.status,201)
  assert.equal((await request('/products')).data.find(product=>product.id===created.data.id).stock,25)
  assert.equal((await request('/admin/products/'+created.data.id,'PATCH',{price:85,stock:24,archived:true},admin.cookie)).status,200)
  assert.equal((await request('/products')).data.some(product=>product.id===created.data.id),false)
  await request('/logout','POST',{},account.cookie)
  assert.equal((await request('/me','GET',undefined,account.cookie)).data,null)
})
test('responsive storefront, search, cart and browser checkout',async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined})
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000}})
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    await page.goto(base)
    await page.getByRole('heading',{name:/Fresh finds\.\s*Every day\./}).waitFor()
    await page.getByRole('link',{name:'View Strawberry'}).waitFor()
    if(process.env.SCREENSHOT_DIR)await page.screenshot({path:join(process.env.SCREENSHOT_DIR,'homeshop-desktop.png'),fullPage:true})
    await page.getByRole('searchbox').count().then(async count=>{
      const input=count?page.getByRole('searchbox'):page.getByRole('textbox',{name:'Search products'})
      await input.fill('Avocado')
      await input.press('Enter')
    })
    await page.getByRole('link',{name:'Fruit',exact:true}).first().click()
    assert.equal(new URL(page.url()).searchParams.get('q'),'Avocado')
    assert.equal(new URL(page.url()).searchParams.get('category'),'Fruit')
    await page.getByRole('button',{name:'Favorite Avocado'}).click()
    await page.getByRole('button',{name:'Add',exact:true}).click()
    await page.getByRole('button',{name:'Add one Avocado'}).click()
    await page.getByRole('button',{name:'Add one Avocado'}).click()
    await page.getByRole('button',{name:'Cart, 3 items'}).click()
    await page.getByRole('progressbar',{name:'Progress toward free delivery'}).waitFor()
    await page.getByRole('link',{name:'Continue to checkout'}).click()
    await page.getByRole('main').getByRole('link',{name:'Sign in',exact:true}).click()
    await page.getByRole('link',{name:'Create an account'}).click()
    await page.getByLabel('Full name').fill('Riya Sharma')
    await page.getByLabel('Email address').fill('riya@example.test')
    await page.getByLabel('Mobile number').fill('9876543211')
    await page.getByLabel('Password',{exact:true}).fill('shopping-is-great')
    await page.getByLabel('Confirm password').fill('shopping-is-great')
    await page.getByRole('button',{name:'Create account'}).click()
    await page.getByLabel('Street address').fill(address.line)
    await page.getByLabel('City',{exact:true}).fill(address.city)
    await page.getByLabel('PIN code').fill(address.pin)
    await page.getByLabel('Coupon code').fill('INVALID')
    await page.getByRole('button',{name:'Apply',exact:true}).click()
    await page.getByRole('alert').filter({hasText:'invalid'}).waitFor()
    await page.getByLabel('Coupon code').fill('FRESH10')
    await page.getByLabel('Coupon code').press('Enter')
    await page.getByText('FRESH10 applied').waitFor()
    await page.getByRole('button',{name:'Place order'}).click()
    await page.getByText('Confirmed',{exact:true}).first().waitFor()
    await page.getByRole('heading',{name:'My orders'}).waitFor()
    await page.getByRole('searchbox',{name:'Search by order ID or product name'}).fill('Avocado')
    await page.getByRole('link',{name:'View details'}).click()
    const detailUrl=page.url()
    for(const width of [320,390,768,1024,1440,1920]){
      await page.setViewportSize({width,height:900})
      await page.goto(detailUrl)
      await page.getByRole('heading',{name:'Delivery progress'}).waitFor()
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    }
    await page.getByRole('button',{name:'Reorder',exact:true}).click()
    await page.getByText(/items added at current prices/).waitFor()
    await page.getByRole('button',{name:'Cancel order',exact:true}).click()
    await page.getByRole('button',{name:'Confirm cancellation'}).click()
    await page.getByText('Order cancelled.',{exact:true}).waitFor()
    await page.reload()
    await page.locator('.history-badge').filter({hasText:'Cancelled'}).waitFor()
    assert.deepEqual(errors,[])
    await page.setViewportSize({width:390,height:844})
    await page.goto(base)
    await page.getByRole('link',{name:'View Strawberry'}).waitFor()
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
    if(process.env.SCREENSHOT_DIR)await page.screenshot({path:join(process.env.SCREENSHOT_DIR,'homeshop-mobile.png'),fullPage:true})
  }finally{await browser.close()}
})
