import {api} from '@/services/api.js'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useLocation} from 'react-router-dom'
import {useSaved} from '@/hooks/useSaved.js'
import {useBasket} from './useBasket.js'

export function useShop() {
  const location=useLocation()
  const [products,setProducts]=useState([])
  const [loading,setLoading]=useState(true)
  const [catalogError,setCatalogError]=useState('')
  const [user,setUser]=useState(null)
  const [sessionLoading,setSessionLoading]=useState(true)
  const [config,setConfig]=useState({})
  const [city]=useSaved('homeshop-city','')
  const [delivery,setDelivery]=useSaved('homeshop-delivery',null)
  const [recent,setRecent]=useSaved('homeshop-recent-products',[])
  const [compare,setCompare]=useSaved('homeshop-compare',[])
  const [shopping,setShopping]=useState({})
  const [discovery,setDiscovery]=useState({})
  const [shoppingError,setShoppingError]=useState('')
  const accountId=useRef(null)
  accountId.current=user?.id
  const [notice,setNotice]=useState('')
  const [error,setError]=useState('')
  const {basket,loading:basketLoading,reload:reloadBasket,update:updateBasket}=useBasket(user?.id??null,sessionLoading,setNotice)
  const {cart,favorites}=basket
  const refresh=useCallback(async()=>{
    setLoading(true)
    setCatalogError('')
    try {const catalog=await api('/products');setProducts(catalog);return catalog}
    catch(error){setCatalogError(error.message)}
    finally{setLoading(false)}
  },[])
  useEffect(()=>{
    refresh()
    api('/me').then(setUser).catch(error=>setError(error.message)).finally(()=>setSessionLoading(false))
    api('/config').then(setConfig).catch(error=>setError(error.message))
    api('/discovery').then(setDiscovery).catch(()=>{})
  },[refresh])
  useEffect(()=>{if(notice){const timer=setTimeout(()=>setNotice(''),3700);return()=>clearTimeout(timer)}},[notice])
  const items=products.filter(product=>cart[product.id]).map(product=>({...product,quantity:cart[product.id]}))
  const subtotal=items.reduce((sum,item)=>sum+item.price*item.quantity,0)
  const count=items.reduce((sum,item)=>sum+item.quantity,0)
  const loadShopping=useCallback(async()=>{
    if(!user?.id)return
    const id=user.id
    try{const data=await api('/shopping');if(accountId.current===id){setShopping(data);setShoppingError('')}}
    catch(error){if(accountId.current===id)setShoppingError(error.message)}
  },[user?.id])
  useEffect(()=>{
    setShopping({});setShoppingError('')
    if(!user?.id)return
    loadShopping()
    const timer=setInterval(loadShopping,15000)
    return()=>clearInterval(timer)
  },[loadShopping,user?.id])
  function remember(id) {
    setRecent(current=>[id,...current.filter(value=>value!==id)].slice(0,16))
  }
  useEffect(()=>{
    const id=Number(location.pathname.match(/^\/product\/(\d+)$/)?.[1])
    if(id)remember(id)
  },[location.pathname])
  function toggleCompare(id) {
    if(compare.includes(id))setCompare(compare.filter(value=>value!==id))
    else if(compare.length<3)setCompare([...compare,id])
    else setNotice('Compare up to three products at a time.')
  }
  async function addBatch(lines,{notify=true}={}) {
    try{
      const result=await updateBasket(()=>({changes:lines.map(({id,quantity})=>({id,change:quantity}))}))
      if(result&&notify)setNotice(result.added?result.added+' added to cart'+(result.missed?' · '+result.missed+' unavailable':''):'These quantities are unavailable.')
      return result
    }catch(error){if(!notify)throw error;setNotice(error.message)}
  }
  function quantity(id,change) {
    updateBasket(()=>({changes:[{id,change}]})).then(result=>{
      if(result?.missed)setNotice('This quantity is unavailable.')
    }).catch(error=>setNotice(error.message))
  }
  function toggleFavorite(id) {
    updateBasket(current=>({
      favorites:current.favorites.includes(id)?current.favorites.filter(value=>value!==id):[...current.favorites,id],
    })).catch(error=>setNotice(error.message))
  }
  async function signIn(account) {
    setUser(account)
  }
  const shop={products,discovery,loading,catalogError,sessionLoading:sessionLoading||basketLoading,user,setUser,config,cart,favorites,quantity,toggleFavorite,items,subtotal,refresh,reloadBasket,notice:setNotice,shopping,shoppingError,loadShopping,delivery,recent,compare,toggleCompare,addBatch}
  return {shop, city, setDelivery, count, notice, setNotice, error, remember, signIn}
}
