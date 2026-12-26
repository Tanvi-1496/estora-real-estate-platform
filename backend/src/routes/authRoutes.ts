import { Router } from 'express'
import { forgotPassword, login, logout, register, resetPassword } from '../controllers/authController.js'
import { authLimiter } from '../middleware/rateLimiter.js'
import { validateBody } from '../middleware/validate.js'
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from '../validators/auth.js'

const router = Router()

router.post('/register', authLimiter, validateBody(registerSchema), register)
router.post('/login', authLimiter, validateBody(loginSchema), login)
router.post('/logout', logout)
router.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), forgotPassword)
router.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), resetPassword)

export default router
