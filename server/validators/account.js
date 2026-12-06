import {z} from 'zod'

export const email = z.string().trim().email().max(160).transform(value=>value.toLowerCase())
export const password = z.string().min(8).max(128)
export const phone = z.string().regex(/^[+\d][\d ()-]{8,17}$/)
export const address = z.object({name:z.string().trim().min(2).max(100),phone,line:z.string().trim().min(8).max(220),city:z.string().trim().min(2).max(80),pin:z.string().regex(/^\d{6}$/),label:z.enum(['Home','Work','Other']).optional()})
