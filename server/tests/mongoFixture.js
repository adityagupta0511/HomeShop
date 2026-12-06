import {randomUUID} from 'node:crypto'
import {MongoClient} from 'mongodb'
import {openStore} from '../models/store.js'

export async function mongoFixture(products) {
  const uri=process.env.TEST_MONGODB_URI
  if(!uri)throw new Error('Set TEST_MONGODB_URI to a disposable MongoDB test server before running integration tests.')
  const database='homeshop_test_'+randomUUID().replaceAll('-','')
  const config={uri,database}
  const store=await openStore(products,config)
  async function cleanup(){
    await store.close()
    const client=new MongoClient(uri,{serverSelectionTimeoutMS:6000})
    try{await client.db(database).dropDatabase()}
    finally{await client.close()}
  }
  return {store,config,cleanup}
}
