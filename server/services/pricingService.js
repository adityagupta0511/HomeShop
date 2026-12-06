const defaultCoupons=[{code:'FRESH10',percent:10,minimum:199,maximum:100,expires:null,active:true}]
export function coupons(state) {return state.coupons??defaultCoupons}
export function eligibleCoupons(state,subtotal) {
  return coupons(state).filter(coupon=>coupon.active&&subtotal>=coupon.minimum&&(!coupon.expires||Date.parse(coupon.expires)>Date.now()))
}
export function basketTotals(state,items,code='') {
  const subtotal=items.reduce((sum,item)=>sum+item.price*item.quantity,0)
  const coupon=eligibleCoupons(state,subtotal).find(item=>item.code===code.trim().toUpperCase())
  const discount=coupon?Math.min(coupon.maximum,Math.floor(subtotal*coupon.percent/100)):0
  const delivery=subtotal>=499?0:29
  return {subtotal,discount,delivery,total:subtotal+delivery-discount}
}
