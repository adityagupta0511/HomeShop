import {fail} from '../utils/httpError.js'
import {requireUser} from '../middleware/session.js'
import {z} from 'zod'

export function createProductController({store, products}) {
  const catalogBrands=new Map(products.filter(product=>product.brand).map(product=>[product.id,product.brand]))
  const featuredIds = new Set(products.filter(product=>product.featured).map(product=>product.id))

  const inventoryFields = z.object({price:z.number().int().min(1).max(100000),stock:z.number().int().min(0).max(100000),archived:z.boolean().optional()})

  const listProducts = async(_req,res)=>res.set('Cache-Control','public, no-cache').json((await store.read()).products.filter(product=>!product.archived).map(product=>({...product,featured:product.featured??featuredIds.has(product.id),brand:product.brand??catalogBrands.get(product.id)})))

  const createProduct = async(req,res)=>{
    const input = inventoryFields.extend({
      name:z.string().trim().min(2).max(120),unit:z.string().trim().min(1).max(35),
      category:z.enum(['Vegetables','Fruit','Dairy & Eggs','Pantry','Snacks','Drinks','Meat & Seafood']),
      image:z.string().regex(/^\/products\/\d+\.webp$/)
    }).parse(req.body)
    if (!products.some(product=>product.image===input.image)) fail(400,'Select an image from the catalog.')
    res.status(201).json(await store.update(state=>{
      requireUser(state,req,['admin'])
      const id = Math.max(...state.products.map(product=>product.id))+1
      const product = {...input,id,subcategory:input.category,original:input.price}
      state.products.push(product)
      return product
    }))
  }

  const updateProduct = async(req,res)=>{
    const input = inventoryFields.parse(req.body)
    res.json(await store.update(state=>{
      requireUser(state,req,['admin'])
      const product = state.products.find(product=>String(product.id)===req.params.id)
      if (!product) fail(404,'Product not found.')
      return Object.assign(product,input)
    }))
  }

  const getDiscovery = async(_req,res)=>{
    const state=await store.read()
    const active=new Map(state.products.filter(product=>!product.archived&&product.stock>0).map(product=>[product.id,product.name]))
    const purchases=new Map()
    for(const order of Object.values(state.orders)){
      if(order.status!=='Delivered')continue
      for(const item of order.items){
        if(active.has(item.id))purchases.set(item.id,(purchases.get(item.id)||0)+item.quantity)
      }
    }
    const since=Date.now()-7*86400000
    const counts=new Map()
    for(const [id,time] of state.searchEvents||[]){
      if(time>=since&&active.has(id))counts.set(id,(counts.get(id)||0)+1)
    }
    res.json({
      popular:[...purchases].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([id])=>id),
      trending:[...counts].filter(([,count])=>count>=2).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([id])=>active.get(id))
    })
  }

  const recordSearch = async(req,res)=>{
    const name=z.string().trim().min(1).max(80).parse(req.body.name).toLowerCase()
    const state=await store.read()
    const product=state.products.find(product=>product.name.toLowerCase()===name&&!product.archived)
    if(product){
      await store.update(db=>{
        const now=Date.now()
        db.searchEvents=[...(db.searchEvents||[]).filter(([,time])=>time>=now-7*86400000),[product.id,now]].slice(-1500)
      })
    }
    res.json({ok:true})
  }

  return { listProducts, createProduct, updateProduct, getDiscovery, recordSearch }
}
