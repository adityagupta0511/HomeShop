import {geocodingEnabled, google, mailer, mapsKey, placesEnabled, razorpay, socialLinks} from '../config/environment.js'

export function createConfigController() {
  const getConfig = (_req,res)=>res.json({razorpay,mapsKey,google,emailEnabled:Boolean(mailer),socialLinks,placesEnabled,geocodingEnabled})

  return { getConfig }
}
