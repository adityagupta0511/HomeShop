import {randomBytes} from 'node:crypto'
import {sessionCookie} from './authService.js'
import {getUser} from '../middleware/session.js'
import {hash} from '../utils/hash.js'
import {fail} from '../utils/httpError.js'

const maxAge=30*24*60*60*1000

export function guestToken(req) {
  return req.headers.cookie?.match(/(?:^|;\s*)homeshop_basket=([a-f0-9]{64})(?:;|$)/)?.[1]
}

export function issueGuestToken(res,token=randomBytes(32).toString('hex')) {
  res.cookie('homeshop_basket',token,{...sessionCookie,maxAge})
  return token
}

function view(user,basket) {
  return {owner:user?.id??null,cart:basket?.cart??{},favorites:basket?.favorites??[]}
}

function guestBasket(state,token) {
  if(!token)return
  const guest=state.guestBaskets?.[hash(token)]
  return guest?.expires>Date.now()?guest:undefined
}

function cartFromProducts(state,items) {
  const cart={}
  for(const product of state.products){
    const quantity=Math.min(items[product.id]||0,product.stock,50)
    if(!product.archived&&quantity>0)cart[product.id]=quantity
  }
  return cart
}

function mergeCart(target,source) {
  for(const [id,quantity] of Object.entries(source)){
    target[id]=Math.max(target[id]||0,quantity)
  }
  return target
}

export async function bootstrapBasket(store,req,token,legacy) {
  const current=await store.read()
  const user=getUser(current,req)
  const guest=guestBasket(current,token)
  if(!(user&&guest)&&!legacy.items.length&&!legacy.favorites.length)return view(user,user||guest)

  return store.update(state=>{
    const user=getUser(state,req)
    const guest=guestBasket(state,token)
    const key=hash(token)
    const cart={}
    for(const item of legacy.items)cart[item.id]=item.quantity
    const favorites=new Set(legacy.favorites)
    if(guest){
      mergeCart(cart,guest.cart||{})
      for(const id of guest.favorites||[])favorites.add(id)
    }
    const validFavorites=state.products.filter(product=>!product.archived&&favorites.has(product.id)).map(product=>product.id)
    const eligible=cartFromProducts(state,cart)
    if(user){
      user.cart=mergeCart(user.cart||{},eligible)
      user.favorites=[...new Set([...(user.favorites||[]),...validFavorites])]
      if(state.guestBaskets)delete state.guestBaskets[key]
      return view(user,user)
    }
    if(Object.keys(eligible).length||validFavorites.length){
      state.guestBaskets??={}
      const basket={cart:eligible,favorites:validFavorites,expires:Date.now()+maxAge}
      state.guestBaskets[key]=basket
      return view(null,basket)
    }
    return view(null,guest)
  })
}

export function updateBasket(store,req,token,input) {
  return store.update(state=>{
    const user=getUser(state,req)
    if((user?.id??null)!==input.owner)fail(409,'Your shopping session changed. Reload your basket and try again.')
    const now=Date.now()
    let basket=user
    if(!basket){
      if(!token)fail(409,'Open your basket before making changes.')
      state.guestBaskets??={}
      for(const [key,item] of Object.entries(state.guestBaskets)){
        if(item.expires<=now)delete state.guestBaskets[key]
      }
      const key=hash(token)
      basket=state.guestBaskets[key]??={cart:{},favorites:[],expires:now+maxAge}
      basket.expires=now+maxAge
    }
    const cart=basket.cart??={}
    const activeProducts=new Map(state.products.filter(product=>!product.archived).map(product=>[product.id,product]))
    let added=0,missed=0
    for(const {id,change} of input.changes||[]){
      const before=cart[id]||0
      const max=Math.min(activeProducts.get(id)?.stock||0,50)
      const amount=change>0?Math.min(change,Math.max(0,max-before)):change
      const next=Math.max(0,before+amount)
      if(next)cart[id]=next
      else delete cart[id]
      if(change>0){added+=amount;missed+=change-amount}
    }
    if(input.favorites){
      basket.favorites=[...new Set(input.favorites)].filter(id=>activeProducts.has(id))
    }
    return {...view(user,basket),added,missed}
  })
}

export function consumeCart(state,order) {
  const cart=state.users[order.userId]?.cart
  if(!cart)return
  for(const item of order.items){
    const remaining=(cart[item.id]||0)-item.quantity
    if(remaining>0)cart[item.id]=remaining
    else delete cart[item.id]
  }
}
