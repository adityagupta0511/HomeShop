import {Router} from 'express'
import {rateLimit} from 'express-rate-limit'
import {createCartController} from '../controllers/cartController.js'

export function createCartRoutes({store, writeLimit}) {
  const router=Router()
  const controller=createCartController({store})
  const cartLimit=rateLimit({windowMs:60000,limit:120,message:{error:'Too many basket updates. Try again shortly.'}})
  router.post('/cart/session', cartLimit, controller.openBasket)
  router.patch('/cart', cartLimit, controller.changeBasket)
  router.post('/cart/quote', writeLimit, controller.quoteCart)
  return router
}
