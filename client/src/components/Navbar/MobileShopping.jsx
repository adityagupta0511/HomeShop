import {ArrowRight, Compass, GitCompareArrows, Heart, House, ShoppingCart, UserRound} from 'lucide-react'
import {Link, NavLink, useLocation} from 'react-router-dom'
import {currency} from '@/utils/format.js'

export function MobileShopping({shop,count,open}) {
  const {pathname}=useLocation()
  const mini=count>0&&!['/checkout','/shop-now','/cart','/login','/register'].includes(pathname)
  const showCompare=shop.compare.length>0&&(/^\/(products|product\/|favorites|categories)/.test(pathname)||pathname==='/')
  return <><div className={'mobile-shopping '+(mini?'has-mini':'')}>
    {mini&&<button className="mobile-mini" onClick={()=>open('cart')}><ShoppingCart size={19}/><span>{count} {count===1?'item':'items'} · {currency(shop.subtotal)}</span><strong>View cart <ArrowRight size={15}/></strong></button>}
    <nav aria-label="Mobile navigation"><NavLink to="/" end><House size={19}/>Home</NavLink><NavLink to="/categories"><Compass size={19}/>Browse</NavLink><NavLink to="/favorites"><Heart size={19}/>Favorites</NavLink><NavLink to={shop.user?'/account':'/login'}><UserRound size={19}/>Account</NavLink></nav>
  </div>{mini&&<button className="desktop-mini button" onClick={()=>open('cart')}><ShoppingCart size={19}/> {count} · {currency(shop.subtotal)} <span>View cart</span></button>}
  {showCompare&&<Link className="compare-entry" to="/compare"><GitCompareArrows size={17}/> Compare ({shop.compare.length})</Link>}</>
}
