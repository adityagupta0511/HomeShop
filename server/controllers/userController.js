import {address, phone} from '../validators/account.js'
import {fail} from '../utils/httpError.js'
import {getUser, requireUser} from '../middleware/session.js'
import {randomUUID} from 'node:crypto'
import {userView} from '../utils/accountView.js'
import {z} from 'zod'

export function createUserController({store}) {
  const owned=async req=>{
    const state=await store.read()
    return [state,requireUser(state,req)]
  }

  const getProfile = async(req,res)=>{
    const user = getUser(await store.read(),req)
    res.json(user ? userView(user) : null)
  }

  const updateProfile = async(req,res)=>{
    const input = z.object({name:z.string().trim().min(2).max(100),phone}).parse(req.body)
    res.json(await store.update(state=>userView(Object.assign(requireUser(state,req),input))))
  }

  const addAddress = async(req,res)=>{
    const input = address.parse(req.body)
    res.json(await store.update(state=>{
      const user = requireUser(state,req)
      if (user.addresses.length>=12) fail(400,'Remove an address before adding another.')
      user.addresses.push({...input,id:randomUUID()})
      return userView(user)
    }))
  }

  const removeAddress = async(req,res)=>{
    res.json(await store.update(state=>{
      const user = requireUser(state,req)
      user.addresses = user.addresses.filter(item=>item.id!==req.params.id)
      return userView(user)
    }))
  }

  const replaceFavorites = async(req,res)=>{
    const ids = z.array(z.number().int()).max(500).parse(req.body)
    res.json(await store.update(state=>{
      const user = requireUser(state,req)
      user.favorites = [...new Set(ids)].filter(id=>state.products.some(item=>item.id===id))
      return userView(user)
    }))
  }

  const getShopping = async(req,res)=>{
    const [state,user]=await owned(req)
    const orders=Object.values(state.orders).filter(order=>order.userId===user.id)
    const tickets=state.messages.filter(message=>message.userId===user.id).reverse()
    const events=orders.flatMap(order=>{
      const events=order.history.map(({status,date},index)=>({id:order.id+':'+index,title:status,at:date}))
      if(order.assignedAt)events.push({id:order.id+':courier',title:'Courier assigned',at:order.assignedAt})
      if(order.paymentId)events.push({id:order.id+':paid',title:'Payment confirmed',at:order.history.find(event=>event.status==='Confirmed')?.date||order.createdAt})
      return events.map(event=>({...event,orderId:order.id,read:Boolean(user.notificationRead?.includes(event.id))}))
    })
    for(const ticket of tickets){
      if(!ticket.updatedAt)continue
      const id=ticket.id+':ticket:'+Date.parse(ticket.updatedAt)
      events.push({id,title:(ticket.topic==='Refund'?'Refund request':'Support request')+' · '+ticket.status,at:ticket.updatedAt,ticketId:ticket.id,read:Boolean(user.notificationRead?.includes(id))})
    }
    if(user.verifiedAt){
      const id=user.id+':verified'
      events.push({id,title:'Email address verified',at:user.verifiedAt,account:true,read:Boolean(user.notificationRead?.includes(id))})
    }
    const notifications=events.sort((a,b)=>b.at.localeCompare(a.at)).slice(0,100)
    res.json({lists:user.lists||[],notifications,purchases:orders.filter(order=>order.status==='Delivered').reverse(),tickets})
  }

  const markNotificationsRead = async(req,res)=>{
    const ids=z.array(z.string().regex(/^[\da-f-]{36}:(?:\d+|courier|paid|ticket:\d+|verified)$/)).max(100).parse(req.body.ids)
    await store.update(state=>{
      const user=requireUser(state,req)
      const own=ids.filter(id=>{
        const [resource,kind]=id.split(':')
        if(kind==='verified')return resource===user.id&&Boolean(user.verifiedAt)
        if(kind==='ticket')return state.messages.some(ticket=>ticket.id===resource&&ticket.userId===user.id)
        return state.orders[resource]?.userId===user.id
      })
      user.notificationRead=[...new Set([...(user.notificationRead||[]),...own])].slice(-500)
    })
    res.json({ok:true})
  }

  return { getProfile, updateProfile, addAddress, removeAddress, replaceFavorites, getShopping, markNotificationsRead }
}
