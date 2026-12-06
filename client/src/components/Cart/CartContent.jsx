import {ArrowRight, ShoppingCart, Truck} from 'lucide-react'
import {BuyButton} from '@/components/Products/BuyButton.jsx'
import {Link} from 'react-router-dom'
import {currency} from '@/utils/format.js'

export function CartContent({shop,close}) {
  if(shop.loading)return <p role="status" className="muted">Loading your cart…</p>
  if(!shop.items.length)return <div className="empty"><ShoppingCart/><h3>Your cart is empty</h3><p>Find something fresh for your basket.</p><Link to="/products" className="button" onClick={close}>Start shopping</Link></div>
  const remaining=Math.max(0,499-shop.subtotal)
  return <div className="cart-content">
    <div className="delivery-progress">
      <p><Truck size={18}/> {remaining?<span><b>{currency(remaining)}</b> away from free delivery</span>:<b>You’ve unlocked free delivery</b>}</p>
      <progress value={Math.min(shop.subtotal,499)} max={499} aria-label="Progress toward free delivery"/>
    </div>
    <div className="basket">{shop.items.map(item=><div className="basket-row" key={item.id}>
      <Link to={'/product/'+item.id} aria-label={item.name}><img src={item.image} alt=""/></Link>
      <div className="basket-item"><Link to={'/product/'+item.id}><b>{item.name}</b></Link><p>{item.unit} · {currency(item.price)} each</p></div>
      <div className="basket-controls"><b>{currency(item.price*item.quantity)}</b><BuyButton product={item} count={item.quantity} onQuantity={shop.quantity}/></div>
    </div>)}</div>
    <div className="cart-summary">
      <div className="basket-total"><span>Subtotal</span><strong>{currency(shop.subtotal)}</strong></div>
      <p className="muted">Final total shown at checkout.</p>
      <Link className="button full" to="/checkout" onClick={close}>Continue to checkout <ArrowRight size={18}/></Link>
    </div>
  </div>
}
