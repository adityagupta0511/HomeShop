import {couponInput, zoneInput} from '../validators/shopping.js'
import {coupons} from '../services/pricingService.js'
import {deliveryZones} from '../services/deliveryService.js'
import {fail} from '../utils/httpError.js'
import {requireUser} from '../middleware/session.js'
import {userView} from '../utils/accountView.js'

export function createAdminController({store}) {
  const getDashboard = async(req,res)=>{
    const state = await store.read()
    requireUser(state,req,['admin'])
    res.json({users:Object.values(state.users).map(userView),messages:state.messages,products:state.products})
  }

  const getShoppingSettings = async(req,res)=>{
    const state=await store.read()
    requireUser(state,req,['admin'])
    res.json({coupons:coupons(state),zones:deliveryZones(state)})
  }

  const saveCoupon = async(req,res)=>{
    const coupon=couponInput.parse(req.body)
    res.json(await store.update(state=>{
      requireUser(state,req,['admin'])
      const existing=coupons(state)
      if(existing.length>=50&&!existing.some(item=>item.code===coupon.code))fail(409,'Coupon limit reached.')
      state.coupons=[...existing.filter(item=>item.code!==coupon.code),coupon]
      return state.coupons
    }))
  }

  const saveDeliveryZones = async(req,res)=>{
    const zones=zoneInput.parse(req.body)
    res.json(await store.update(state=>{
      requireUser(state,req,['admin'])
      state.deliveryZones=Object.fromEntries(zones.map(({pin,etaMinutes})=>[pin,etaMinutes]))
      return state.deliveryZones
    }))
  }

  return { getDashboard, getShoppingSettings, saveCoupon, saveDeliveryZones }
}
