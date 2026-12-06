import {api} from '@/services/api.js'

let scriptPromise

export function loadRazorpay() {
  if(window.Razorpay)return Promise.resolve(window.Razorpay)
  scriptPromise??=new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://checkout.razorpay.com/v1/checkout.js'
    const fail=()=>{clearTimeout(timeout);script.remove();reject(new Error('Could not load Razorpay Checkout.'))}
    const timeout=setTimeout(fail,12000)
    script.onload=()=>{clearTimeout(timeout);if(window.Razorpay)resolve(window.Razorpay);else fail()}
    script.onerror=fail
    document.head.append(script)
  }).catch(error=>{scriptPromise=undefined;throw error})
  return scriptPromise
}

export function openPayment(Razorpay,order,user,onError) {
  return new Promise((resolve,reject)=>{
    let verifying=false
    const checkout=new Razorpay({
      key:order.keyId,amount:Math.round(order.total*100),currency:'INR',order_id:order.gatewayId,name:'HomeShop',
      prefill:{name:user.name,email:user.email,contact:user.phone},
      theme:{color:'#14543d'},
      ...(order.method==='upi'&&{config:{display:{blocks:{upi:{name:'UPI',instruments:[{method:'upi'}]}},sequence:['block.upi'],preferences:{show_default_blocks:false}}}}),
      handler:result=>{
        verifying=true
        api('/orders/'+order.id+'/payment','POST',result).then(resolve,reject)
      },
      modal:{ondismiss:()=>!verifying&&reject(new Error('Checkout was closed. You can resume payment from My orders.'))}
    })
    checkout.on('payment.failed',()=>onError('Payment failed. You can retry in the payment window.'))
    checkout.open()
  })
}
