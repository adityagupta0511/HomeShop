import {ArrowRight, ChevronRight, MessageCircle, Package} from 'lucide-react'
import {Link, useParams} from 'react-router-dom'
import {useState} from 'react'

const help={
  faq:{
    title:'Frequently asked questions',
    intro:'Find answers about shopping, paying and following your HomeShop order.',
    sections:[
      ['How do I track an order?','Sign in and open My orders to see the latest status. A courier map appears for an active delivery when location sharing is available.','My orders','/orders'],
      ['How do I pay?','Cash on delivery is available at checkout. Online payment appears when Razorpay is configured.'],
      ['How do I update a delivery address?','Manage saved addresses in My account. To request a change to an order you already placed, contact support with its order number.','My addresses','/account?section=addresses'],
      ['Can I cancel an order or request a refund?','Contact support with the order number and what happened. See the cancellation and refund pages for the current process.','Cancellation policy','/legal/cancellation'],
    ],
  },
  delivery:{
    title:'Shipping & delivery',
    intro:'Review the delivery charge and address at checkout before placing your order.',
    sections:[
      ['Delivery charges','The checkout currently charges ₹29 for delivery on merchandise subtotals below ₹499. Delivery is free when the merchandise subtotal reaches ₹499, before coupons.'],
      ['Check your delivery status','Sign in to My orders to see whether an order is confirmed, packing, out for delivery or delivered.','Track order','/orders'],
      ['Coverage and timing','HomeShop’s service areas, delivery slots and estimated arrival times require confirmation. Contact support to check availability for your address.'],
    ],
  },
  returns:{
    title:'Returns & refunds',
    intro:'Contact support if an item is missing, damaged or different from what you ordered.',
    sections:[
      ['Request a review','Include your order number, the affected items and a short description of the issue. Support can review your request and confirm the available options.'],
      ['Item eligibility','Return windows, collection arrangements and any restrictions on perishable items require confirmation.','Read the refund policy','/legal/refunds'],
    ],
  },
}

const legal={
  privacy:{
    title:'Privacy policy',
    intro:'How HomeShop uses information entered in the storefront.',
    sections:[
      ['Account and shopping information','HomeShop stores the contact information you provide when creating an account, along with saved addresses, favorites and order details. This information supports account access, checkout and delivery.'],
      ['Browser storage and connected services','HomeShop uses a session cookie for sign-in and browser storage for preferences and cart or wishlist state. Online payments, Google sign-in and map features use their respective providers when enabled.'],
      ['Privacy requests','Contact support to ask about accessing, correcting or deleting your information. The business operator’s identity, retention periods and formal privacy contact require confirmation.'],
    ],
  },
  terms:{
    title:'Terms & conditions',
    intro:'How the HomeShop storefront handles orders, prices and account access.',
    sections:[
      ['Ordering and prices','Review product quantities, the delivery address, charges and total at checkout. The server checks stock and recalculates the order total when you submit.'],
      ['Account and order details','Keep your sign-in details private and provide accurate contact and delivery information. Review submitted orders in My orders.','My orders','/orders'],
      ['Business details','The legal operator, service areas and governing terms require confirmation. Contact support for current information about a specific order.'],
    ],
  },
  cancellation:{
    title:'Cancellation policy',
    intro:'To request cancellation, contact support with your order number as soon as possible.',
    sections:[
      ['Send your request','Find the order number in My orders and include it in your support message. Support can check the current order status and confirm available options.','My orders','/orders'],
      ['What needs confirmation','Cancellation windows, fees and eligibility once packing or delivery starts require confirmation. Sending a request does not update the order status automatically.'],
    ],
  },
  refunds:{
    title:'Refund policy',
    intro:'Support reviews refund requests against the order and payment details.',
    sections:[
      ['Request a refund review','Share the order number, affected items, reason for the request and payment method. Avoid including card details or sign-in credentials in your message.'],
      ['What needs confirmation','Refund eligibility, approval timing and the method used to return funds require confirmation. Contact support for the status of your request.'],
    ],
  },
}

export function HelpCenter() {
  const [query,setQuery]=useState('')
  const answers=Object.values(help).flatMap(article=>article.sections).filter(section=>section.join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <main className="wrap page help-page">
    <div className="help-intro"><h1>How can we help?</h1><p>Find shopping answers, check your order or contact HomeShop support.</p></div>
    <form className="form help-search" onSubmit={event=>event.preventDefault()}><label>Search help articles<input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Try delivery, payment or refunds"/></label></form>
    {query.trim()?<div className="panel help-article">{answers.length?answers.map(([title,body,label,to])=><section key={title}><h2>{title}</h2><p>{body}</p>{to&&<Link className="text-link" to={to}>{label}</Link>}</section>):<p>No matching answers. <Link className="text-link" to="/contact">Contact support</Link></p>}</div>:<div className="help-grid">
      <Link className="panel help-card" to="/orders"><Package size={22}/><div><h2>Track an order</h2><p>Check the latest status in My orders.</p></div><ArrowRight size={18}/></Link>
      <Link className="panel help-card" to="/contact"><MessageCircle size={22}/><div><h2>Contact support</h2><p>Send us a message about your account or an order.</p></div><ArrowRight size={18}/></Link>
      {Object.entries(help).map(([slug,item])=><Link className="panel help-card" to={'/help/'+slug} key={slug}><div><h2>{item.title}</h2><p>{item.intro}</p></div><ArrowRight size={18}/></Link>)}
    </div>}
  </main>
}

export function HelpArticle({kind}) {
  const {slug}=useParams()
  const articles=kind==='legal'?legal:help
  const item=Object.hasOwn(articles,slug)?articles[slug]:undefined
  return <main className="wrap page help-page narrow">
    <div className="crumb"><Link to="/help">Help center</Link><ChevronRight size={14}/>{item?.title||'Page not found'}</div>
    {item?<><div className="help-intro"><h1>{item.title}</h1><p>{item.intro}</p></div>
      <div className="panel help-article">{item.sections.map(([heading,body,label,to])=><section key={heading}><h2>{heading}</h2><p>{body}</p>{to&&<Link className="text-link" to={to}>{label} <ArrowRight size={16}/></Link>}</section>)}</div>
    </>:<h1>Page not found</h1>}
    <Link className="button" to="/contact">Contact support <ArrowRight size={17}/></Link>
  </main>
}
