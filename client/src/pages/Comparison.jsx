import {Link} from 'react-router-dom'
import {currency} from '@/utils/format.js'

function unitPrice(product) {
  const match=product.unit?.trim().match(/^(\d+(?:\.\d+)?)\s*(kg|g|ml|l)$/i)
  if(!match)return '—'
  const unit=match[2].toLowerCase()
  const quantity=Number(match[1])*(unit==='g'||unit==='ml'?0.001:1)
  return quantity?currency(product.price/quantity)+' / '+(['g','kg'].includes(unit)?'kg':'L'):'—'
}

export function Comparison({shop}) {
  const items=shop.compare.map(id=>shop.products.find(product=>product.id===id)).filter(Boolean)
  const rows=[['Brand',p=>p.brand||'—'],['Current price',p=>currency(p.price)],['Pack size',p=>p.unit],['Unit price',unitPrice],['Rating',p=>p.rating??'No rating'],['Availability',p=>p.stock?'In stock':'Sold out']]
  return <main className="wrap page"><h1>Compare products</h1>{items.length?<div className="table-scroll" tabIndex={0} role="region" aria-label="Product comparison table"><table className="comparison"><thead><tr><th scope="col">Product</th>{items.map(product=><th key={product.id} scope="col"><Link to={'/product/'+product.id}><img src={product.image} alt="" />{product.name}</Link><button className="text-link" onClick={()=>shop.toggleCompare(product.id)}>Remove</button></th>)}</tr></thead><tbody>{rows.map(([label,value])=><tr key={label}><th scope="row">{label}</th>{items.map(product=><td key={product.id}>{value(product)}</td>)}</tr>)}</tbody></table></div>:<p>Select Compare on up to three products while you shop.</p>}<Link className="button" to="/products">Browse products</Link></main>
}
