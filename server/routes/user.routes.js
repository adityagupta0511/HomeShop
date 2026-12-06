import {Router} from 'express'
import {createUserController} from '../controllers/userController.js'

export function createUserRoutes({store, writeLimit}) {
  const router=Router()
  const controller=createUserController({store})
  router.get('/me', controller.getProfile)
  router.patch('/me', writeLimit, controller.updateProfile)
  router.post('/addresses', writeLimit, controller.addAddress)
  router.delete('/addresses/:id', controller.removeAddress)
  router.put('/favorites', writeLimit, controller.replaceFavorites)
  router.get('/shopping', controller.getShopping)
  router.post('/notifications/read', writeLimit, controller.markNotificationsRead)
  return router
}
