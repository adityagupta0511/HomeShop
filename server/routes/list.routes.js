import {Router} from 'express'
import {createListController} from '../controllers/listController.js'

export function createListRoutes({store, writeLimit}) {
  const router=Router()
  const controller=createListController({store})
  router.post('/lists', writeLimit, controller.createList)
  router.put('/lists/:id', writeLimit, controller.updateList)
  router.delete('/lists/:id', writeLimit, controller.deleteList)
  return router
}
