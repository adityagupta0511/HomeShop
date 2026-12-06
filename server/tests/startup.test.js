import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {storageConfig} from '../config/database.js'

test('the app refuses to listen without Atlas settings in development and production', ()=>{
  for(const mode of ['development','production']){
    const result=spawnSync(process.execPath,[fileURLToPath(new URL('../server.js',import.meta.url))],{
      env:{...process.env,NODE_ENV:mode,MONGODB_URI:'',MONGODB_DATABASE:''},encoding:'utf8',timeout:5000,
    })
    assert.equal(result.status,1)
    assert.match(result.stderr,/HomeShop startup failed: Set MONGODB_URI and MONGODB_DATABASE/)
    assert.doesNotMatch(result.stdout,/HomeShop listening/)
  }
  assert.throws(()=>storageConfig({MONGODB_URI:'mongodb://127.0.0.1:27017',MONGODB_DATABASE:'test'}),/connection string from MongoDB Atlas/)
  assert.deepEqual(storageConfig({MONGODB_URI:'mongodb+srv://example.mongodb.net/?retryWrites=true',MONGODB_DATABASE:'homeshop'}),{
    uri:'mongodb+srv://example.mongodb.net/?retryWrites=true',database:'homeshop',
  })
})
