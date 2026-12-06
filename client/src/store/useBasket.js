import {useCallback,useEffect,useRef,useState} from 'react'
import {api} from '@/services/api.js'

const empty={cart:{},favorites:[]}
const cartKey='homeshop-cart'
const favoritesKey='homeshop-favorites'

function legacyBasket() {
  try{
    const cart=JSON.parse(localStorage.getItem(cartKey))||{}
    const favorites=JSON.parse(localStorage.getItem(favoritesKey))||[]
    return {
      items:Object.entries(cart).map(([id,quantity])=>({id:Number(id),quantity}))
        .filter(({id,quantity})=>Number.isSafeInteger(id)&&id>0&&Number.isInteger(quantity)&&quantity>0&&quantity<=50).slice(0,100),
      favorites:Array.isArray(favorites)?favorites.filter(id=>Number.isSafeInteger(id)&&id>0).slice(0,500):[],
    }
  }catch{return {items:[],favorites:[]}}
}

export function useBasket(owner,sessionLoading,notice) {
  const [basket,setBasket]=useState(null)
  const [errorOwner,setErrorOwner]=useState(undefined)
  const snapshot=useRef(null)
  const identity=useRef(owner)
  identity.current=owner
  const queue=useRef(Promise.resolve())

  const enqueue=useCallback(task=>{
    const pending=queue.current.then(task)
    queue.current=pending.catch(()=>{})
    return pending
  },[])

  const reload=useCallback(async()=>{
    if(sessionLoading)return
    const expected=owner
    try{
      return await enqueue(async()=>{
        if(identity.current!==expected)return
        const result=await api('/cart/session','POST',legacyBasket())
        if(result.owner!==expected||identity.current!==expected)return
        snapshot.current=result
        setBasket(result)
        setErrorOwner(undefined)
        localStorage.removeItem(cartKey)
        localStorage.removeItem(favoritesKey)
        return result
      })
    }catch(error){
      if(identity.current===expected){setErrorOwner(expected);notice(error.message)}
    }
  },[enqueue,notice,owner,sessionLoading])

  useEffect(()=>{reload()},[reload])

  function update(build) {
    const expected=owner
    return enqueue(async()=>{
      if(identity.current!==expected)return
      if(snapshot.current?.owner!==expected)throw new Error('Your basket is unavailable. Reload the page and try again.')
      const result=await api('/cart','PATCH',{owner:expected,...build(snapshot.current)})
      if(identity.current!==expected)return
      snapshot.current=result
      setBasket(result)
      return result
    })
  }

  return {
    basket:basket?.owner===owner?basket:empty,
    loading:sessionLoading||(basket?.owner!==owner&&errorOwner!==owner),
    reload,
    update,
  }
}
