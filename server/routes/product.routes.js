import {Router} from 'express'
import {createProductController} from '../controllers/productController.js'

export function createProductRoutes({store, products, writeLimit}) {
  const router=Router()
  const controller=createProductController({store, products})
  router.get('/products', controller.listProducts)
  router.post('/admin/products', writeLimit, controller.createProduct)
  router.patch('/admin/products/:id', writeLimit, controller.updateProduct)
  router.get('/discovery', controller.getDiscovery)
  router.post('/discovery/search', writeLimit, controller.recordSearch)
  return router
}
