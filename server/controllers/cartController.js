import {bootstrapBasket,guestToken,issueGuestToken,updateBasket} from '../services/cartService.js'
import {basketTotals, eligibleCoupons} from '../services/pricingService.js'
import {fail} from '../utils/httpError.js'
import {lines} from '../validators/shopping.js'
import {requireUser} from '../middleware/session.js'
import {z} from 'zod'

export function createCartController({store}) {
  const owned=async req=>{
    const state=await store.read()
    return [state,requireUser(state,req)]
  }

  const quoteCart = async(req,res)=>{
    const input=z.object({items:lines,coupon:z.string().max(32).default('')}).parse(req.body)
    const [state]=await owned(req)
    const items=input.items.map(item=>{
      const product=state.products.find(product=>product.id===item.id&&!product.archived)
      if(!product||product.stock<item.quantity)fail(409,'Review your cart. A product is no longer available in that quantity.')
      return {...item,price:product.price}
    })
    const totals=basketTotals(state,items,input.coupon)
    if(input.coupon&&!totals.discount)fail(400,'That coupon is invalid or your cart does not meet its requirements.')
    res.json({...totals,coupons:eligibleCoupons(state,totals.subtotal)})
  }

  const favorites=z.array(z.number().int().positive()).max(500)
  const bootstrap=z.object({items:lines,favorites})
  const changes=z.array(z.object({id:z.number().int().positive(),change:z.number().int().min(-50).max(50)})).max(100)
  const mutation=z.object({owner:z.string().uuid().nullable(),changes:changes.optional(),favorites:favorites.optional()})
  const openBasket=async(req,res)=>{
    const legacy=bootstrap.parse(req.body)
    const token=issueGuestToken(res,guestToken(req))
    res.json(await bootstrapBasket(store,req,token,legacy))
  }
  const changeBasket=async(req,res)=>{
    const input=mutation.parse(req.body)
    res.json(await updateBasket(store,req,guestToken(req),input))
  }

  return { quoteCart, openBasket, changeBasket }
}
