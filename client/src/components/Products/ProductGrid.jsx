import {BuyButton} from '@/components/Products/BuyButton.jsx'
import {Heart, Search} from 'lucide-react'
import {Link} from 'react-router-dom'
import {currency} from '@/utils/format.js'
import {picks} from '@/constants/catalog.js'

function ProductCard({product,shop}) {
  const saved=shop.favorites.includes(product.id)
  const discounted=product.original>product.price
  return <article className="product-card">
    <div className="product-image">
      {discounted&&<span className="sale">{Math.round((1-product.price/product.original)*100)}% OFF</span>}
      <button aria-label={(saved?'Remove favorite ':'Favorite ')+product.name} aria-pressed={saved} className={'favorite icon '+(saved?'saved':'')} onClick={()=>shop.toggleFavorite(product.id)}><Heart size={18}/></button>
      <Link to={'/product/'+product.id} aria-label={'View '+product.name}><img src={product.image} alt={product.name} loading="lazy"/></Link>
    </div>
    <div className="product-copy"><small>{product.category}</small><Link className="product-name" to={'/product/'+product.id}>{product.name}</Link><p>{product.unit}</p>
      <div className="product-tools"><button type="button" onClick={()=>shop.quickView(product.id)}>Quick view</button><button type="button" aria-pressed={shop.compare.includes(product.id)} onClick={()=>shop.toggleCompare(product.id)}>Compare</button></div>
      <div className="product-bottom"><div><strong>{currency(product.price)}</strong>{discounted&&<del>{currency(product.original)}</del>}</div><BuyButton product={product} count={shop.cart[product.id]} onQuantity={shop.quantity}/></div>
    </div>
  </article>
}

export function ProductGrid({products,shop,empty='No products found.'}) {
  if (shop.loading) return <div className="product-grid" role="status" aria-label="Loading products">{picks.map(id=><div key={id} className="skeleton"/>)}</div>
  return products.length?<div className="product-grid">{products.map(product=><ProductCard key={product.id} product={product} shop={shop}/>)}</div>:<div className="empty"><Search/><h3>{empty}</h3><Link className="button" to="/products">Browse products</Link></div>
}
