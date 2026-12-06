import {ArrowRight, ArrowUpRight, Banknote, Bell, CreditCard, Facebook, Instagram, Linkedin, MessageCircle, ShoppingCart} from 'lucide-react'
import {Link} from 'react-router-dom'
import {Logo} from '@/components/common/Brand.jsx'

const shopLinks=[
  ['Home','/'],['All products','/products'],['Categories','/categories'],
  ['Offers','/products?deals=1'],['About us','/about'],['Contact us','/contact'],
]

const supportLinks=[
  ['Help center','/help'],['FAQs','/help/faq'],['Track order','/orders'],
  ['Contact support','/contact'],['Shipping & delivery','/help/delivery'],['Returns & refunds','/help/returns'],
]

const legalLinks=[
  ['Privacy policy','/legal/privacy'],['Terms & conditions','/legal/terms'],
  ['Cancellation policy','/legal/cancellation'],['Refund policy','/legal/refunds'],
]

const socialIcons={instagram:Instagram,facebook:Facebook,linkedin:Linkedin}

function FooterLinks({title,links,children}) {
  return <nav className="footer-links" aria-label={title}>
    <h2>{title}</h2>
    <ul>{links.map(([label,to])=><li key={label}><Link to={to}>{label}</Link></li>)}{children}</ul>
  </nav>
}

export function SiteFooter({user,config,openNotifications}) {
  const accountLinks=[
    user?['My profile','/account']:['Sign in','/login'],
    ['My orders','/orders'],['My addresses','/account?section=addresses'],
    ['Wishlist','/favorites'],['Shopping cart','/cart'],
  ]
  return <footer className="site-footer">
    <div className="wrap">
      <div className="footer-main">
        <div className="footer-brand">
          <Logo tone="dark"/>
          <p>Fresh groceries, pantry staples and everyday essentials in one convenient shop.</p>
          <Link className="footer-brand-link" to="/products">Shop groceries <ArrowRight size={17}/></Link>
          {Object.entries(config.socialLinks||{}).some(([name])=>socialIcons[name])&&<div className="footer-social" aria-label="HomeShop social profiles">
            {Object.entries(config.socialLinks).map(([name,url])=>{
              const Icon=socialIcons[name]
              return Icon?<a key={name} href={url} aria-label={name[0].toUpperCase()+name.slice(1)} target="_blank" rel="noopener noreferrer"><Icon size={17}/></a>:null
            })}
          </div>}
        </div>
        <FooterLinks title="Quick links" links={shopLinks}/>
        <FooterLinks title="Customer support" links={supportLinks}/>
        <FooterLinks title="My account" links={accountLinks}>
          <li><button onClick={openNotifications}>Notifications <Bell size={13}/></button></li>
        </FooterLinks>
        <FooterLinks title="Legal & information" links={legalLinks}/>
      </div>
      <div className="footer-services">
        <Link to="/contact" className="footer-help"><span className="footer-service-icon"><MessageCircle size={19}/></span><span><b>Need help with an order?</b><small>Contact HomeShop support</small></span><ArrowUpRight size={16}/></Link>
        <div className="footer-payment"><span className="footer-service-icon"><CreditCard size={19}/></span><div><b>Payment at checkout</b><div className="payment-methods"><span><Banknote size={15}/> Cash on delivery</span>{config.razorpay&&<span><ShoppingCart size={15}/> Online via Razorpay</span>}</div></div></div>
      </div>
      <div className="footer-bottom"><p>© {new Date().getFullYear()} HomeShop. All rights reserved.</p><nav aria-label="Footer legal"><Link to="/legal/privacy">Privacy policy</Link><Link to="/legal/terms">Terms & conditions</Link></nav></div>
    </div>
  </footer>
}
