import {readFile} from 'node:fs/promises'
import {storageConfig} from '../config/database.js'
import {connectStore} from '../models/store.js'

function validate(state) {
  const object=value=>value&&typeof value==='object'&&!Array.isArray(value)
  if(!object(state)||!Array.isArray(state.products)||!Array.isArray(state.messages)||
    !Number.isSafeInteger(state.revision)||state.revision<0||
    ['users','sessions','orders','locations'].some(key=>!object(state[key]))){
    throw new Error('Expected a HomeShop runtime store snapshot. The catalog seed is not a database backup.')
  }
  return state
}

let connection
try{
  const [file,mode,...extra]=process.argv.slice(2)
  if(!file||(mode&&mode!=='--apply')||extra.length)throw new Error('Usage: npm run db:import -- /path/to/store.json [--apply]')
  let parsed
  try{parsed=JSON.parse(await readFile(file,'utf8'))}
  catch{throw new Error('Could not read the snapshot or parse its JSON. Check the file path and format.')}
  const state=validate(parsed)
  console.log(JSON.stringify({
    products:state.products.length,users:Object.keys(state.users).length,orders:Object.keys(state.orders).length,
    supportRequests:state.messages.length,revision:state.revision,
  }))
  if(mode!=='--apply')console.log('Dry run. No connection or write was performed.')
  else{
    const config=storageConfig()
    connection=await connectStore(config)
    if(await connection.collection.findOne({_id:'main'},{projection:{_id:1}})){
      throw new Error('Target already has a HomeShop store. No records were replaced. Use a new database to stage this import.')
    }
    try{await connection.collection.insertOne({...state,_id:'main'})}
    catch(error){
      if(error.code===11000)throw new Error('The target was initialized concurrently. No records were replaced.')
      throw new Error('Atlas rejected the snapshot ('+error.name+'). Check write permissions and document size.')
    }
    console.log('Imported the HomeShop snapshot into '+config.database+'.store.')
  }
}catch(error){
  console.error('HomeShop import failed: '+error.message)
  process.exitCode=1
}finally{
  await connection?.close()
}
