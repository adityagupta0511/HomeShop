import {MongoClient} from 'mongodb'
import {storageConfig} from '../config/database.js'

export async function connectStore({uri,database}) {
  let client
  try{
    client=new MongoClient(uri,{serverSelectionTimeoutMS:6000})
    await client.connect()
    const db=client.db(database)
    await db.command({ping:1})
    return {collection:db.collection('store'),close:()=>client.close()}
  }catch(error){
    await client?.close().catch(()=>{})
    // Driver errors can include URI components. Log a safe error class instead.
    throw new Error('MongoDB connection failed ('+error.name+'). Check the Atlas cluster, database user, connection string and Network Access allowlist.')
  }
}

export async function openStore(seed,config=storageConfig()) {
  const {collection,close}=await connectStore(config)
  const initial={products:seed,users:{},sessions:{},orders:{},messages:[],locations:{},revision:0}
  try{
    await collection.updateOne({_id:'main'},{$setOnInsert:initial},{upsert:true})
  }catch(error){
    await close().catch(()=>{})
    throw new Error('MongoDB store initialization failed ('+error.name+'). Check write permissions on MONGODB_DATABASE.')
  }
  const read=async()=>{
    const state=await collection.findOne({_id:'main'})
    if(!state)throw new Error('MongoDB store document is missing.')
    return state
  }
  let queue=Promise.resolve()
  function update(change) {
    const pending=queue.then(async()=>{
      for(let attempt=0;attempt<8;attempt++){
        const state=await read()
        const result=change(state)
        const revision=state.revision++
        const write=await collection.replaceOne({_id:'main',revision},state)
        if(write.modifiedCount)return result
      }
      throw Object.assign(new Error('The store is busy. Try again.'),{status:503})
    })
    queue=pending.catch(()=>{})
    return pending
  }
  return {read,update,close}
}
