import {Router} from 'express'
import {createPaymentController} from '../controllers/paymentController.js'

export function createPaymentRoutes({store, writeLimit}) {
  const router=Router()
  const controller=createPaymentController({store})
  router.post('/orders/:id/payment', writeLimit, controller.verifyPayment)
  router.get('/orders/:id/payment', controller.getPendingPayment)
  router.post('/orders/:id/payment/retry', writeLimit, controller.retryPayment)
  router.post('/webhooks/razorpay', controller.webhook)
  router.post('/orders/:id/reconcile', writeLimit, controller.reconcilePayment)
  return router
}
