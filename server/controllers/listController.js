import {fail} from '../utils/httpError.js'
import {listInput} from '../validators/shopping.js'
import {randomUUID} from 'node:crypto'
import {requireUser} from '../middleware/session.js'

export function createListController({store}) {
  const createList = async(req,res)=>{
    const input=listInput.parse(req.body)
    res.status(201).json(await store.update(state=>{
      const user=requireUser(state,req)
      user.lists??=[]
      if(user.lists.length>=25)fail(409,'You can save up to 25 lists.')
      if(input.items.some(item=>!state.products.some(product=>product.id===item.id)))fail(400,'A product could not be found.')
      const list={...input,id:randomUUID()}
      user.lists.push(list)
      return list
    }))
  }

  const updateList = async(req,res)=>{
    const input=listInput.parse(req.body)
    res.json(await store.update(state=>{
      const user=requireUser(state,req)
      const list=user.lists?.find(list=>list.id===req.params.id)
      if(!list)fail(404,'Grocery list not found.')
      if(input.items.some(item=>!state.products.some(product=>product.id===item.id)))fail(400,'A product could not be found.')
      return Object.assign(list,input)
    }))
  }

  const deleteList = async(req,res)=>{
    await store.update(state=>{
      const user=requireUser(state,req)
      if(!user.lists?.some(list=>list.id===req.params.id))fail(404,'Grocery list not found.')
      user.lists=user.lists.filter(list=>list.id!==req.params.id)
    })
    res.json({ok:true})
  }

  return { createList, updateList, deleteList }
}
