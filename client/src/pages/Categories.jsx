import {ArrowRight, Grid2X2} from 'lucide-react'
import {BrowseLink, EditorialCTA, basket, findCategory} from '@/components/common/Editorial.jsx'
import {CategoryGrid} from '@/components/Categories/CategoryGrid.jsx'
import {Link} from 'react-router-dom'
import {categoryLink} from '@/constants/categories.js'

import '@/styles/discovery.css'

const freshPicks=[
  ['Vegetables','Shop fresh produce','Leafy greens and vegetables for your next meal.'],
  ['Dairy & Eggs','Explore dairy','Milk for your morning cup, eggs for breakfast.'],
  ['Snacks','Browse snacks','Something sweet or savory for your next break.'],
]

export function CategoriesPage({shop,children}) {
  return <main className="wrap editorial-page">
    <section className="editorial-hero categories-hero">
      <div className="editorial-intro">
        <span className="eyebrow"><Grid2X2 size={15}/> EXPLORE HOMESHOP</span>
        <h1>Everything you need,<br className="desktop-break"/> <em>all in one place.</em></h1>
        <p>From farm-fresh vegetables to pantry favorites, find your everyday essentials across our grocery categories.</p>
        <BrowseLink to="/products">Explore products</BrowseLink>
      </div>
      <div className="category-hero-art" aria-hidden="true"><img src={basket} alt="" fetchPriority="high"/></div>
    </section>
    <section className="editorial-section" aria-labelledby="browse-departments">
      <div className="editorial-heading"><h2 id="browse-departments">Shop by category</h2><Link className="text-link" to="/products">View all products <ArrowRight size={17}/></Link></div>
      <CategoryGrid products={shop.loading||shop.catalogError?undefined:shop.products}/>
    </section>
    <section className="editorial-section" aria-labelledby="fresh-picks">
      <div className="editorial-heading"><h2 id="fresh-picks">Fresh picks for every day</h2></div>
      <div className="fresh-grid">{freshPicks.map(([name,title,description])=>{
        const category=findCategory(name)
        return <Link key={name} className="fresh-pick focus-visible:outline-offset-4" style={{'--category-color':category.color}} to={categoryLink(name)}>
          <img src={category.art} alt="" loading="lazy"/><div><h3>{title}</h3><p>{description}</p><span className="text-link">Shop now <ArrowRight size={15}/></span></div>
        </Link>
      })}</div>
    </section>
    <section className="editorial-section" aria-labelledby="popular-products">
      <div className="editorial-heading"><div><h2 id="popular-products">Popular across HomeShop</h2><p>Featured picks from our catalog</p></div><Link className="text-link" to="/products">Shop all <ArrowRight size={17}/></Link></div>
      {shop.catalogError?<div className="empty" role="status"><p>Featured products are temporarily unavailable.</p><button className="secondary" onClick={shop.refresh}>Try again</button></div>:children}
    </section>
    <EditorialCTA/>
  </main>
}
