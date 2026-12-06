import {Router} from 'express'
import {createDeliveryController} from '../controllers/deliveryController.js'

export function createDeliveryRoutes({store, writeLimit}) {
  const router=Router()
  const controller=createDeliveryController({store})
  router.get('/delivery/:pin', controller.checkAvailability)
  router.get('/places', writeLimit, controller.searchPlaces)
  router.get('/places/:id', writeLimit, controller.getPlace)
  router.get('/geocode', writeLimit, controller.reverseGeocode)
  return router
}
