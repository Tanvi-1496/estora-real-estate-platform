import { Router } from 'express'
import {
  addFavorite,
  changePassword,
  getDashboardSummary,
  getFavorites,
  getMe,
  removeFavorite,
  updateProfile,
} from '../controllers/userController.js'
import { requireAuth } from '../middleware/auth.js'
import { uploadAvatarImage } from '../middleware/upload.js'
import { validateBody } from '../middleware/validate.js'
import { changePasswordSchema, updateProfileSchema } from '../validators/auth.js'

const router = Router()

router.use(requireAuth)

router.get('/me', getMe)
router.put('/profile', uploadAvatarImage, validateBody(updateProfileSchema), updateProfile)
router.put('/change-password', validateBody(changePasswordSchema), changePassword)
router.get('/dashboard', getDashboardSummary)
router.get('/favorites', getFavorites)
router.post('/favorites/:propertyId', addFavorite)
router.delete('/favorites/:propertyId', removeFavorite)

export default router
