import {AppRoutes} from '@/routes/AppRoutes.jsx'
import {ArrowRight, Heart} from 'lucide-react'
import {BuyButton} from '@/components/Products/BuyButton.jsx'
import {CartContent} from '@/components/Cart/CartContent.jsx'
import {DeliveryPicker} from '@/components/Header/DeliveryPicker.jsx'
import {Header} from '@/components/Header/Header.jsx'
import {Link} from 'react-router-dom'
import {MobileShopping} from '@/components/Navbar/MobileShopping.jsx'
import {Modal} from '@/components/common/Modal.jsx'
import {Notifications} from '@/components/Notifications/Notifications.jsx'
import {SiteFooter} from '@/components/Footer/SiteFooter.jsx'
import {currency} from '@/utils/format.js'
import {useCallback, useEffect, useState} from 'react'

export function MainLayout({shop, location, city, setDelivery, count, notice, setNotice, error, remember, signIn}) {
  const [dialog,setDialog]=useState('')
  const [quickId,setQuickId]=useState(null)
  useEffect(()=>{window.scrollTo(0,0);setDialog('')},[location.pathname,location.search])
  function quickView(id) {
    remember(id);setQuickId(id);setDialog('product')
  }
  shop={...shop,quickView}
  const {products,config,user,delivery,discovery,catalogError,refresh,loadShopping,shopping,cart,quantity,favorites,toggleFavorite}=shop
  const quickProduct=products.find(product=>product.id===quickId)
  const unread=user?(shopping.notifications||[]).filter(item=>!item.read).length:0
  const close=useCallback(()=>setDialog(''),[])
  const open=next=>{if(next==='notifications')loadShopping();setDialog(next)}
  return <>
    <a className="skip" href="#content">Skip to content</a>
    <Header user={user} count={count} city={city} delivery={delivery} open={open} products={products} unread={unread} trending={discovery.trending}/>
    <div id="content">
      {(error||catalogError&&!['/categories','/all-category','/about'].includes(location.pathname))&&<div className="wrap error"  role="alert">{error||catalogError} <button onClick={error?()=>window.location.reload():refresh}>Retry</button></div>}
      <AppRoutes shop={shop} signIn={signIn}/>
    </div>
    <SiteFooter user={user} config={config} openNotifications={()=>open('notifications')}/>
    {dialog==='cart'&&<Modal title="Your cart" close={close} drawer><CartContent shop={shop} close={close}/></Modal>}
    <MobileShopping shop={shop} count={count} open={open}/>
    {dialog==='location'&&<Modal title="Delivery location" close={close}><DeliveryPicker shop={shop} onSelect={selected=>{setDelivery(selected);close();setNotice(selected.status==='available'?'Delivery location saved.':'Location saved. Delivery coverage has not been verified.')}}/></Modal>}
    {dialog==='notifications'&&<Modal title="Notifications" close={close}><Notifications shop={shop}/></Modal>}
    {dialog==='product'&&quickProduct&&<Modal title={quickProduct.name} close={close}>
      <div className="quick-product"><img src={quickProduct.image} alt={quickProduct.name}/><p className="muted">{quickProduct.brand?quickProduct.brand+' · ':''}{quickProduct.subcategory} · {quickProduct.unit}</p>
      {quickProduct.description&&<p>{quickProduct.description}</p>}
      <div className="detail-price"><strong>{currency(quickProduct.price)}</strong>{quickProduct.original>quickProduct.price&&<><del>{currency(quickProduct.original)}</del><small>{Math.round((1-quickProduct.price/quickProduct.original)*100)}% off</small></>}</div>
      <p>{quickProduct.stock?'In stock':'Sold out'}</p><div className="detail-actions"><BuyButton product={quickProduct} count={cart[quickId]} onQuantity={quantity}/><button className="secondary" aria-pressed={favorites.includes(quickId)} onClick={()=>toggleFavorite(quickId)}><Heart size={17}/>{favorites.includes(quickId)?'Saved to wishlist':'Save to wishlist'}</button></div>
      <Link className="text-link" to={'/product/'+quickId}>View product details <ArrowRight size={17}/></Link></div>
    </Modal>}
    {notice&&<div className="toast" role="status">{notice}</div>}
  </>
}
