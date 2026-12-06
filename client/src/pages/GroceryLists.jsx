import {Link} from 'react-router-dom'
import {api} from '@/services/api.js'
import {useState} from 'react'

export function GroceryLists({shop}) {
  const [name,setName]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  async function save(path,method,body) {
    setBusy(true);setError('')
    try{await api(path,method,body);await shop.loadShopping();return true}
    catch(error){setError(error.message);return false}
    finally{setBusy(false)}
  }
  return <main className="wrap page narrow"><h1>My Grocery Lists</h1>
    {!shop.user?<Link to="/login" className="button" state={{next:'/lists'}}>Sign in</Link>:<>
      <form className="panel list-create form" onSubmit={async event=>{event.preventDefault();if(await save('/lists','POST',{name,items:[]}))setName('')}}><label>List name<input value={name} required maxLength={65} onChange={event=>setName(event.target.value)} placeholder="Weekly groceries"/></label><button className="button" disabled={busy}>Create list</button></form>
      {(error||shop.shoppingError)&&<p role="alert" className="error">{error||shop.shoppingError}</p>}
      {(shop.shopping.lists||[]).map(list=><GroceryList key={list.id} list={list} shop={shop} busy={busy} save={save}/>)}
    </>}
  </main>
}

function GroceryList({list,shop,busy,save}) {
  const [name,setName]=useState(list.name)
  const [items,setItems]=useState(list.items)
  const [choice,setChoice]=useState('')
  const path='/lists/'+list.id
  return <section className="panel list-panel"><form className="form" onSubmit={event=>{event.preventDefault();save(path,'PUT',{name,items})}}>
    <label>List name<input value={name} required maxLength={65} onChange={event=>setName(event.target.value)}/></label>
    {items.map(item=>{
      const product=shop.products.find(product=>product.id===item.id)
      return <div className="list-row" key={item.id}><span>{product?.name||'Unavailable product'}</span><label><span>Quantity</span><input type="number" min="1" max="50" value={item.quantity} required onChange={event=>setItems(current=>current.map(row=>row.id===item.id?{...row,quantity:Number(event.target.value)}:row))}/></label><button type="button" className="text-link" onClick={()=>setItems(current=>current.filter(row=>row.id!==item.id))}>Remove</button></div>
    })}
    <label>Add product<select value={choice} onChange={event=>setChoice(event.target.value)}><option value="">Select a product</option>{shop.products.filter(product=>!items.some(item=>item.id===product.id)).map(product=><option key={product.id} value={product.id}>{product.name}</option>)}</select></label>
    <div className="editorial-actions"><button type="button" className="secondary" disabled={!choice} onClick={()=>{setItems([...items,{id:Number(choice),quantity:1}]);setChoice('')}}>Add product</button><button className="button" disabled={busy}>Save list</button><button type="button" className="secondary" disabled={busy||!list.items.length} onClick={()=>shop.addBatch(list.items)}>Add saved items to cart</button><button type="button" className="text-link" disabled={busy} onClick={()=>{if(window.confirm('Delete this grocery list?'))save(path,'DELETE')}}>Delete list</button></div>
  </form></section>
}
