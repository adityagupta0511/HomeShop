import {createConfigRoutes} from './config.routes.js'
import {createProductRoutes} from './product.routes.js'
import {createUserRoutes} from './user.routes.js'
import {createAuthRoutes} from './auth.routes.js'
import {createSupportRoutes} from './support.routes.js'
import {createOrderRoutes} from './order.routes.js'
import {createPaymentRoutes} from './payment.routes.js'
import {createAdminRoutes} from './admin.routes.js'
import {createDeliveryRoutes} from './delivery.routes.js'
import {createCartRoutes} from './cart.routes.js'
import {createListRoutes} from './list.routes.js'

export function mountApiRoutes(app, context) {
  app.use('/api', createConfigRoutes(context), createProductRoutes(context), createUserRoutes(context), createAuthRoutes(context), createSupportRoutes(context), createOrderRoutes(context), createPaymentRoutes(context), createAdminRoutes(context), createDeliveryRoutes(context), createCartRoutes(context), createListRoutes(context))
}
