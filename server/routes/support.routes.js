import {Router} from 'express'
import {createSupportController} from '../controllers/supportController.js'

export function createSupportRoutes({store, writeLimit}) {
  const router=Router()
  const controller=createSupportController({store})
  router.post('/contact', writeLimit, controller.createRequest)
  router.patch('/admin/tickets/:id', writeLimit, controller.updateRequest)
  return router
}
