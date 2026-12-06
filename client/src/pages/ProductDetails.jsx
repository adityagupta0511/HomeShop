import {BuyButton} from '@/components/Products/BuyButton.jsx'
import {ChevronRight, Heart, Truck} from 'lucide-react'
import {Link, useLocation} from 'react-router-dom'
import {ProductGrid} from '@/components/Products/ProductGrid.jsx'
import {SectionTitle} from '@/components/common/SectionTitle.jsx'
import {categoryLink} from '@/constants/categories.js'
import {currency} from '@/utils/format.js'

export function Details({shop}) {
  const id=Number(useLocation().pathname.split('/').at(-1))
  const product=shop.products.find(item=>item.id===id)
  if(!product)return <main className="wrap page"><h1>{shop.loading?'Loading product…':'Product not found'}</h1><Link to="/products">Browse the catalog</Link></main>
  return <main className="wrap page"><div className="crumb"><Link to="/products">Shop</Link><ChevronRight size={14}/><Link to={categoryLink(product.category)}>{product.category}</Link><ChevronRight size={14}/>{product.name}</div><div className="details"><div className="detail-image"><img src={product.image} alt={product.name}/></div><div><small className="eyebrow">{product.category}</small><h1>{product.name}</h1><p>{product.unit} · {product.stock?'In stock':'Out of stock'}</p><div className="detail-price"><strong>{currency(product.price)}</strong>{product.original>product.price&&<del>{currency(product.original)}</del>}</div>
    <div className="detail-actions"><BuyButton product={product} count={shop.cart[id]} onQuantity={shop.quantity}/><button className="secondary" onClick={()=>shop.toggleFavorite(id)}><Heart size={18}/>{shop.favorites.includes(id)?'Remove favorite':'Save to favorites'}</button></div><p className="muted"><Truck size={17}/> Free delivery on baskets of ₹499 or more.</p></div></div>
    <section className="home-section"><SectionTitle title="You may also like" to={categoryLink(product.category)}/><ProductGrid shop={shop} products={shop.products.filter(item=>item.category===product.category&&item.id!==id).slice(0,5)}/></section>
  </main>
}
