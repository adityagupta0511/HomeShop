import {api} from '@/services/api.js'
import {useCallback,useEffect,useRef,useState} from 'react'

export function useOrders(user) {
  const owner=user?.id
  const version=useRef(0)
  const [result,setResult]=useState({})
  const refresh=useCallback(async()=>{
    if(!owner)return
    const request=++version.current
    try{
      const orders=await api('/orders')
      if(request===version.current)setResult({owner,orders,error:''})
    }catch(error){
      if(request===version.current)setResult(previous=>({owner,orders:previous.owner===owner?previous.orders:[],error:error.message}))
    }
  },[owner])
  useEffect(()=>{
    if(!owner)return
    refresh()
    const timer=window.setInterval(refresh,15000)
    return()=>{version.current++;window.clearInterval(timer)}
  },[owner,refresh])
  return {orders:result.owner===owner?result.orders||[]:[],loading:Boolean(owner&&owner!==result.owner),error:result.owner===owner?result.error:'',refresh}
}
