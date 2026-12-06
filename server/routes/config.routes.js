import {Router} from 'express'
import {createConfigController} from '../controllers/configController.js'

export function createConfigRoutes() {
  const router=Router()
  const controller=createConfigController()
  router.get('/config', controller.getConfig)
  return router
}
