import express from 'express'
import helmet from 'helmet'
import {fileURLToPath} from 'node:url'
import {previewEmbed,secure} from './config/environment.js'
import {apiError,apiRequest,createRateLimits} from './middleware/api.js'
import {mountApiRoutes} from './routes/index.js'

const dist = fileURLToPath(new URL('../client/dist/', import.meta.url))
const publicFiles = fileURLToPath(new URL('../client/public/', import.meta.url))

export function createApp({store, products}) {
  const app=express()
  if (process.env.SOURCE_ARCHIVE) {
    app.get('/homeshop-source.zip', (_req,res)=>res.download(process.env.SOURCE_ARCHIVE,'HomeShop.zip'))
  }
  if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1)
  app.use(helmet({xFrameOptions:previewEmbed?false:undefined,contentSecurityPolicy:{directives:{
    frameAncestors:previewEmbed?["'self'",'https://chatgpt.com']:["'self'"],
    scriptSrc:["'self'", 'https://checkout.razorpay.com'],
    frameSrc:['https://api.razorpay.com','https://www.google.com'],
    connectSrc:["'self'", 'https://api.razorpay.com'],
    styleSrc:["'self'","'unsafe-inline'",'https://fonts.googleapis.com'],
    fontSrc:["'self'",'https://fonts.gstatic.com'],
    upgradeInsecureRequests: secure ? [] : null
  }}}))
  app.use('/api/webhooks/razorpay',express.raw({type:'application/json',limit:'48kb'}))
  app.use(express.json({limit:'48kb'}))
  app.use('/api',apiRequest)
  mountApiRoutes(app,{store,products,...createRateLimits()})
  app.use('/api',(_req,res)=>res.status(404).json({error:'This endpoint could not be found.'}))
  if (process.env.SOURCE_ARCHIVE) {
    app.get('/download',(_req,res)=>res.sendFile(publicFiles+'download.html'))
  }
  if (process.env.UI_AUDIT_DIR) app.use('/ui-audit',express.static(process.env.UI_AUDIT_DIR))
  app.use(express.static(dist))
  app.use(express.static(publicFiles))
  app.get(/.*/,(_req,res)=>res.sendFile(dist+'index.html'))
  app.use(apiError)
  return app
}
