import {Router} from 'express'
import {createOrderController} from '../controllers/orderController.js'

export function createOrderRoutes({store, writeLimit}) {
  const router=Router()
  const controller=createOrderController({store})
  router.post('/orders', writeLimit, controller.placeOrder)
  router.get('/orders', controller.listOrders)
  router.get('/orders/:id', controller.getOrder)
  router.patch('/orders/:id', writeLimit, controller.updateDelivery)
  router.post('/orders/:id/cancel', writeLimit, controller.cancelOrder)
  router.get('/orders/:id/invoice', controller.downloadInvoice)
  return router
}
