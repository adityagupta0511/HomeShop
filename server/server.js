import {once} from 'node:events'
import {createApp} from './app.js'
import {storageConfig} from './config/database.js'
import {openStore} from './models/store.js'
import {seedStaffAccounts} from './services/authService.js'
import {loadCatalog} from './services/catalogService.js'

let store
try {
  const config=storageConfig()
  const products=await loadCatalog()
  store=await openStore(products,config)
  await seedStaffAccounts(store)
  console.log('MongoDB Atlas connected. Database: '+config.database)
  const port=Number(process.env.PORT||3001)
  const server=createApp({store,products}).listen(port,'0.0.0.0')
  await once(server,'listening')
  console.log('HomeShop listening on '+port)
  for(const signal of ['SIGINT','SIGTERM']){
    process.once(signal,()=>server.close(()=>{store.close().catch(()=>{process.exitCode=1})}))
  }
} catch(error) {
  console.error('HomeShop startup failed: '+error.message)
  await store?.close().catch(()=>{})
  process.exitCode=1
}
