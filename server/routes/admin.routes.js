import {Router} from 'express'
import {createAdminController} from '../controllers/adminController.js'

export function createAdminRoutes({store, writeLimit}) {
  const router=Router()
  const controller=createAdminController({store})
  router.get('/admin', controller.getDashboard)
  router.get('/admin/shopping', controller.getShoppingSettings)
  router.put('/admin/coupons', writeLimit, controller.saveCoupon)
  router.put('/admin/delivery', writeLimit, controller.saveDeliveryZones)
  return router
}
