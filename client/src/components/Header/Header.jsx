import {ArrowRight, ArrowUpRight, Bell, ChevronDown, Heart, MapPin, ShoppingCart, Truck, UserRound} from 'lucide-react'
import {Link, useLocation} from 'react-router-dom'
import {Logo} from '@/components/common/Brand.jsx'
import {SmartSearch} from '@/components/Search/SmartSearch.jsx'

export function Header({user,count,city,delivery,open,products,unread,trending}) {
  const location=useLocation()
  const isOffers=new URLSearchParams(location.search).has('deals')
  return <>
    <div className="topline"><Truck size={15}/> Free delivery on orders ₹499 and above <Link to="/products">Shop now <ArrowRight size={13}/></Link></div>
    <header className="site-header">
      <div className="wrap masthead">
        <Logo/>
        <button className="location" onClick={()=>open('location')}><MapPin size={20}/><span><small>{delivery?.etaMinutes?delivery.etaMinutes+' min':delivery?.status==='unverified'?'Check coverage':'Deliver to'}</small><b>{delivery?.label||delivery?.city||delivery?.pin||city||'Location'}</b></span><ChevronDown size={14}/></button>
        <SmartSearch products={products} trending={trending}/>
        <div className="actions">
          <button className="icon" aria-label={unread?'Notifications, '+unread+' unread':'Notifications'} onClick={()=>open('notifications')}><Bell size={20}/>{unread>0&&<i className="notification-count">{unread>99?'99+':unread}</i>}</button>
          <Link className="icon" aria-label="Favorites" to="/favorites"><Heart size={21}/></Link>
          <Link className="account-link" aria-label={user?'My account':'Sign in'} to={user?'/account':'/login'}><UserRound size={20}/><span>{user?user.name.split(' ')[0]:'Sign in'}</span></Link>
          <button className="cart-head" onClick={()=>open('cart')} aria-label={'Cart, '+count+' items'}><ShoppingCart size={19}/><span>Cart</span><b>{count}</b></button>
        </div>
      </div>
      <nav className="wrap nav" aria-label="Main navigation">
        <Link className={location.pathname==='/'?'active':''} to="/">Home</Link>
        <Link className={location.pathname==='/products'&&!isOffers?'active':''} to="/products">Shop all</Link>
        <Link aria-current={['/categories','/all-category'].includes(location.pathname)?'page':undefined} className={['/categories','/all-category'].includes(location.pathname)?'active':''} to="/categories">Categories</Link>
        <Link to="/products?deals=1" className={'deals-link '+(location.pathname==='/products'&&isOffers?'active':'')}>Offers</Link>
        <Link to="/about" aria-current={location.pathname==='/about'?'page':undefined} className={location.pathname==='/about'?'active':''}>About us</Link>
        <Link className="nav-support" to="/contact">Need help? <ArrowUpRight size={15}/></Link>
      </nav>
    </header>
  </>
}
