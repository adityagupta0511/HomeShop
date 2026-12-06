import {z} from 'zod'
import {address} from './account.js'

export const orderInput = z.object({items:z.array(z.object({id:z.number().int(),quantity:z.number().int().min(1).max(50)})).min(1).max(100),address,coupon:z.string().trim().max(32).default(''),method:z.enum(['cod','online','upi']),requestId:z.string().uuid()})
