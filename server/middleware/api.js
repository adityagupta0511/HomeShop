import {rateLimit} from 'express-rate-limit'
import {z} from 'zod'

export function apiRequest(req,res,next) {
  res.set('Cache-Control','no-store')
  if (!['GET','HEAD','OPTIONS'].includes(req.method)) {
    const origin = req.get('origin')
    if (origin && new URL(origin).host !== req.get('host') && origin !== process.env.APP_ORIGIN) {
      return res.status(403).json({error:'Request origin is not permitted.'})
    }
    if (!req.is('application/json')) return res.status(415).json({error:'Use JSON for this request.'})
  }
  next()
}

export function createRateLimits() {
  const authLimit = rateLimit({windowMs:15*60*1000,limit:35,message:{error:'Too many attempts. Try again later.'}})
  const writeLimit = rateLimit({windowMs:60*1000,limit:35,message:{error:'Too many requests. Try again shortly.'}})
  return {authLimit,writeLimit}
}

export function apiError(error,_req,res,_next) {
  if (error instanceof z.ZodError) return res.status(400).json({error:error.issues.map(issue=>issue.path.join('.')+': '+issue.message).join(' • ')})
  const status = error.status || 500
  if (status>=500) console.error(error.message)
  res.status(status).json({error:status===500?'Something went wrong. Please try again.':error.message})
}
