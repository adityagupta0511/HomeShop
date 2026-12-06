import {email} from '../validators/account.js'
import {fail} from '../utils/httpError.js'
import {getUser, requireUser} from '../middleware/session.js'
import {randomUUID} from 'node:crypto'
import {z} from 'zod'

export function createSupportController({store}) {
  const date=()=>new Date().toISOString()

  const createRequest = async(req,res)=>{
    const input = z.object({name:z.string().trim().min(2).max(100),email,message:z.string().trim().min(10).max(2000),orderId:z.string().uuid().optional(),topic:z.enum(['Delivery','Payment','Refund','Order','Other']).default('Other')}).parse(req.body)
    const ticket=await store.update(state=>{
      const user=getUser(state,req)
      if(input.orderId&&(!user||state.orders[input.orderId]?.userId!==user.id))fail(404,'Order not found.')
      const message={...input,userId:user?.id,id:randomUUID(),status:'Open',at:new Date().toISOString()}
      state.messages.push(message)
      return message
    })
    res.status(201).json({ok:true,id:ticket.id})
  }

  const updateRequest = async(req,res)=>{
    const input=z.object({status:z.enum(['Open','In review','Resolved']),reply:z.string().trim().max(2000)}).parse(req.body)
    res.json(await store.update(state=>{
      requireUser(state,req,['admin'])
      const ticket=state.messages.find(message=>message.id===req.params.id)
      if(!ticket)fail(404,'Support request not found.')
      return Object.assign(ticket,input,{updatedAt:date()})
    }))
  }

  return { createRequest, updateRequest }
}
