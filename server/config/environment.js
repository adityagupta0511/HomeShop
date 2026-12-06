import nodemailer from 'nodemailer'
export const secure = process.env.NODE_ENV === 'production' || process.env.SECURE_COOKIE === '1'
export const razorpay = Boolean(process.env.RAZORPAY_KEY_SECRET && (process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_') || (process.env.NODE_ENV==='production' && process.env.RAZORPAY_MODE==='live' && process.env.RAZORPAY_WEBHOOK_SECRET && process.env.RAZORPAY_KEY_ID?.startsWith('rzp_live_'))))
export const mapsKey = process.env.GOOGLE_MAPS_EMBED_KEY || ''
export const origin = process.env.APP_ORIGIN
export const previewEmbed = process.env.PREVIEW_EMBED === '1'
export const google = Boolean(origin && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
export const mailer = origin && process.env.SMTP_URL && process.env.MAIL_FROM ? nodemailer.createTransport(process.env.SMTP_URL) : null
export const googleRedirect = origin + '/api/auth/google/callback'
export const placesKey=process.env.GOOGLE_PLACES_KEY
export const placesEnabled=Boolean(placesKey)
export const geocodingKey=process.env.GOOGLE_GEOCODING_KEY
export const geocodingEnabled=Boolean(geocodingKey)
export const socialLinks = {}
for (const [platform,host] of Object.entries({instagram:'instagram.com',facebook:'facebook.com',linkedin:'linkedin.com'})) {
  const configured = process.env['SOCIAL_'+platform.toUpperCase()+'_URL']
  if (!configured) continue
  try {
    const url = new URL(configured)
    if (url.protocol==='https:' && url.hostname.replace(/^www\./,'')===host && url.pathname!=='/' && !url.username && !url.password) {
      socialLinks[platform] = url.href
    }
  } catch {
    console.warn('Invalid HomeShop social URL for '+platform)
  }
}
