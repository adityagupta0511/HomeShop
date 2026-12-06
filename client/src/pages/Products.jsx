import {ChevronRight} from 'lucide-react'
import {Link, useLocation} from 'react-router-dom'
import {ProductGrid} from '@/components/Products/ProductGrid.jsx'
import {categories} from '@/constants/categories.js'
import {matchesProduct} from '@/utils/productSearch.js'
import {useState} from 'react'

export function Products({shop,forced}) {
  const {search}=useLocation()
  const params=new URLSearchParams(search)
  const category=forced||params.get('category')
  const query=params.get('q')?.trim()||''
  const deals=params.has('deals')
  const [sort,setSort]=useState('')
  const [inStock,setInStock]=useState(false)
  function filterLink(name) {
    const next=new URLSearchParams(search)
    if(name)next.set('category',name)
    else next.delete('category')
    return '/products'+(next.size?'?'+next:'')
  }
  const products=shop.products.filter(product=>(!inStock||product.stock>0)&&(!category||product.category===category)&&(!deals||product.original>product.price)&&(!query||matchesProduct(product,query)))
  if(sort)products.sort((first,second)=>sort==='low'?first.price-second.price:second.price-first.price)
  return <main className="wrap page"><div className="crumb"><Link to="/">Home</Link><ChevronRight size={14}/> Shop</div><h1>{query?'Search results':category|| (deals?'Offers':'Shop groceries')}</h1>
    <div className="filters"><Link className={!category?'selected':''} to={filterLink('')}>All products</Link>{categories.map(item=><Link key={item.name} to={filterLink(item.name)} className={category===item.name?'selected':''}>{item.name}</Link>)}</div>
    <label className="stock-filter"><input type="checkbox" checked={inStock} onChange={event=>setInStock(event.target.checked)}/> In stock only</label>
    <div className="catalog-bar"><p>{shop.loading?'Finding products…':products.length+' products'}{query&&' for “'+query+'”'}</p><label>Sort by <select value={sort} onChange={event=>setSort(event.target.value)}><option value="">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label></div>
    <ProductGrid products={products} shop={shop}/>
  </main>
}
