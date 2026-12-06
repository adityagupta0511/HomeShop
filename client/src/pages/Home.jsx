import {ArrowDown, ArrowRight, Leaf, ShieldCheck, Truck} from 'lucide-react'
import {CategoryGrid} from '@/components/Categories/CategoryGrid.jsx'
import {Link} from 'react-router-dom'
import {ProductGrid} from '@/components/Products/ProductGrid.jsx'
import {SectionTitle} from '@/components/common/SectionTitle.jsx'
import {categoryLink} from '@/constants/categories.js'
import {picks} from '@/constants/catalog.js'

export function Home({shop}) {
  const recent=shop.recent.map(id=>shop.products.find(product=>product.id===id)).filter(Boolean)
  const completed=shop.shopping.purchases||[]
  const purchased=[...new Set(completed.flatMap(order=>order.items.map(item=>item.id)))].map(id=>shop.products.find(product=>product.id===id&&product.stock)).filter(Boolean)
  const baseCategory=(recent[0]||purchased[0])?.category
  const popular=[...new Set([...(shop.discovery.popular||[]),...picks])].map(id=>shop.products.find(product=>product.id===id)).filter(Boolean).slice(0,5)
  const recommended=baseCategory?shop.products.filter(product=>product.category===baseCategory&&product.stock&&!shop.recent.includes(product.id)&&!purchased.some(item=>item.id===product.id)).slice(0,5):[]
  return <main className="wrap home">
    <section className="hero">
      <img className="hero-image" src="/hero.webp" alt="A wicker basket full of seasonal produce"/>
      <div className="hero-copy"><h1>Fresh finds.<br/>{' '}<em>Every day.</em></h1><p>Fresh produce and pantry favorites, delivered to your door.</p>
        <Link className="button hero-button" to="/products">Shop groceries <ArrowRight size={18}/></Link>
      </div>
      <a className="hero-down" href="#browse" aria-label="Browse categories"><ArrowDown size={16}/></a>
    </section>
    <section className="benefits" aria-label="HomeShop benefits">
      <div><span><Truck size={21}/></span><div><b>Doorstep delivery</b><small>Groceries when you need them</small></div></div>
      <div><span><Leaf size={21}/></span><div><b>Freshness first</b><small>Produce and pantry favorites</small></div></div>
      <div><span><ShieldCheck size={21}/></span><div><b>Shop with confidence</b><small>Clear prices, easy checkout</small></div></div>
    </section>
    <section id="browse" className="home-section home-categories" aria-labelledby="home-category-title">
      <div className="editorial-heading"><div><span className="eyebrow">EXPLORE CATEGORIES</span><h2 id="home-category-title">Shop by Category</h2><p>Find everything you need for your everyday shopping.</p></div><Link className="text-link" to="/categories">View all categories <ArrowRight size={17}/></Link></div>
      <CategoryGrid/>
    </section>
    <section className="home-section"><SectionTitle title="Popular picks" subtitle={shop.discovery.popular?.length?'From delivered orders and featured products':undefined} to="/products" label="Shop all products"/><ProductGrid shop={shop} products={popular}/></section>
    {purchased.length>0&&<section className="home-section"><SectionTitle title="Buy again" subtitle="Available now from your delivered orders" to="/orders" label="View past orders"/><ProductGrid shop={shop} products={purchased.slice(0,5)}/></section>}
    {recent.length>0&&<section className="home-section"><SectionTitle title="Recently viewed"/><ProductGrid shop={shop} products={recent.slice(0,5)}/></section>}
    {recommended.length>0&&<section className="home-section"><SectionTitle title="Recommended for you" subtitle={'More to explore in '+baseCategory} to={categoryLink(baseCategory)}/><ProductGrid shop={shop} products={recommended}/></section>}
    <section className="promo"><div><h2>A little off your grocery run.</h2><p>Find marked-down groceries and see eligible coupons at checkout.</p></div><Link className="button" to="/products?deals=1">Explore offers <ArrowRight size={17}/></Link></section>
  </main>
}
