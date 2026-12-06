import {Router} from 'express'
import {createAuthController} from '../controllers/authController.js'

export function createAuthRoutes({store, authLimit}) {
  const router=Router()
  const controller=createAuthController({store})
  router.post('/register', authLimit, controller.register)
  router.post('/login', authLimit, controller.login)
  router.get('/auth/google', authLimit, controller.startGoogleSignIn)
  router.get('/auth/google/callback', authLimit, controller.finishGoogleSignIn)
  router.post('/forgot-password', authLimit, controller.requestPasswordReset)
  router.post('/reset-password', authLimit, controller.resetPassword)
  router.post('/send-verification', authLimit, controller.requestEmailVerification)
  router.post('/verify-email', authLimit, controller.verifyEmail)
  router.post('/logout', controller.logout)
  return router
}
