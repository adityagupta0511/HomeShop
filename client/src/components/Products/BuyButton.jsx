import {Minus, Plus} from 'lucide-react'

export function BuyButton({product,count,onQuantity}) {
  if (count) return <div className="stepper"><button aria-label={'Remove one '+product.name} onClick={()=>onQuantity(product.id,-1)}><Minus size={15}/></button><b>{count}</b><button aria-label={'Add one '+product.name} onClick={()=>onQuantity(product.id,1)} disabled={count>=Math.min(product.stock,50)}><Plus size={15}/></button></div>
  return <button className="add" disabled={!product.stock} onClick={()=>onQuantity(product.id,1)}>{product.stock?<><Plus size={16}/> Add</>:'Sold out'}</button>
}
