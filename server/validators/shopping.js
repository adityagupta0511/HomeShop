import {z} from 'zod'

const line = z.object({id:z.number().int().positive(),quantity:z.number().int().min(1).max(50)})
export const lines = z.array(line).max(100).refine(items=>new Set(items.map(item=>item.id)).size===items.length,'Duplicate products are not allowed.')
export const pin = z.string().regex(/^\d{6}$/)
const couponCode = z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{2,25}$/)
export const couponInput = z.object({
  code:couponCode,percent:z.number().int().min(1).max(90),minimum:z.number().int().min(0).max(100000),
  maximum:z.number().int().min(1).max(100000),expires:z.string().datetime().nullable(),active:z.boolean()
})
export const zoneInput=z.array(z.object({pin,etaMinutes:z.number().int().min(1).max(1440).nullable()})).max(200)
export const listInput=z.object({name:z.string().trim().min(1).max(65),items:lines})
