import {ArrowRight, ArrowUpRight, Check, Leaf, PackageCheck, Search, ShieldCheck, ShoppingBag, ShoppingCart} from 'lucide-react'
import {BrowseLink, EditorialCTA, basket, findCategory} from '@/components/common/Editorial.jsx'
import {Link} from 'react-router-dom'
import {categoryLink} from '@/constants/categories.js'

const features=[
  [Search,'Easy shopping','Search by name or browse by category to find what you need.'],
  [ShoppingBag,'A well-stocked basket','Shop produce, pantry staples, dairy, snacks and drinks together.'],
  [ShieldCheck,'Clear checkout','Review your delivery charges and order total before you place your order.'],
  [PackageCheck,'Order updates','Follow your order’s progress in My orders.'],
]

const steps=[
  [Search,'Browse products','Find your essentials by category or search.'],
  [ShoppingCart,'Add to cart','Choose your quantities and review your basket.'],
  [Check,'Checkout & track','Confirm your delivery address and follow updates in My orders.'],
]

export function AboutPage() {
  return <main className="wrap editorial-page about-page">
    <section className="editorial-hero about-hero">
      <div className="editorial-intro">
        <span className="eyebrow"><Leaf size={16}/> ABOUT HOMESHOP</span>
        <h1>Fresh groceries.<br className="desktop-break"/> <em>Better everyday living.</em></h1>
        <p>HomeShop brings fresh produce, pantry staples and your favorite groceries together in one convenient online store.</p>
        <div className="editorial-actions items-start"><BrowseLink to="/products">Explore products</BrowseLink><BrowseLink secondary to="/categories">Browse categories</BrowseLink></div>
      </div>
      <div className="about-hero-art">
        <img className="about-basket" src={basket} alt="Basket of fresh vegetables" fetchPriority="high"/>
        <img className="about-fruit" src="/products/1.webp" alt=""/>
        <img className="about-dairy" src={findCategory('Dairy & Eggs').art} alt=""/>
      </div>
    </section>
    <section className="editorial-section about-story">
      <img src="/editorial/produce-shelf.webp" alt="Shelves stocked with fresh fruit and vegetables" loading="lazy"/>
      <div><span className="eyebrow">OUR STORY</span><h2>Making everyday shopping easier.</h2>
        <p>Some days you’re shopping for the week. Other days you just need milk and something for dinner. HomeShop gives you one place to do both.</p>
        <p>Browse familiar categories, save favorites for later, and check prices and pack sizes as you build your basket.</p>
      </div>
    </section>
    <section className="editorial-section" aria-labelledby="why-homeshop">
      <div className="editorial-heading"><h2 id="why-homeshop">Why shop with HomeShop?</h2></div>
      <div className="about-feature-grid">{features.map(([Icon,label,description])=><article key={label}><span className="about-icon"><Icon size={22}/></span><h3>{label}</h3><p>{description}</p></article>)}</div>
    </section>
    <section className="editorial-section about-process" aria-labelledby="shopping-steps">
      <div className="editorial-heading"><h2 id="shopping-steps">Shopping made simple.</h2></div>
      <ol>{steps.map(([Icon,label,description])=><li key={label}><span className="about-icon"><Icon size={22}/></span><h3>{label}</h3><p>{description}</p></li>)}</ol>
    </section>
    <section className="editorial-section" aria-labelledby="about-range">
      <div className="editorial-heading"><h2 id="about-range">Everything your home needs.</h2><Link className="text-link" to="/categories">View all categories <ArrowRight size={17}/></Link></div>
      <div className="about-showcase">{[['Vegetables','Fresh produce'],['Dairy & Eggs','Dairy & eggs'],['Snacks','Snacks'],['Drinks','Beverages'],['Pantry','Pantry essentials']].map(([name,label])=>{
        const category=findCategory(name)
        return <Link key={name} className="showcase-item focus-visible:outline-offset-4" to={categoryLink(name)} style={{'--category-color':category.color}}><div><img src={category.art} alt="" loading="lazy"/></div><span>{label}<ArrowUpRight size={17}/></span></Link>
      })}</div>
    </section>
    <EditorialCTA about/>
  </main>
}
