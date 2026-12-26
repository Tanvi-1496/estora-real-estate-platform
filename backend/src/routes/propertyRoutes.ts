import { Router } from 'express'
import {
  createProperty,
  deleteProperty,
  getMyProperties,
  getPropertyById,
  listProperties,
  updateProperty,
} from '../controllers/propertyController.js'
import { requireAuth } from '../middleware/auth.js'
import { uploadPropertyImages } from '../middleware/upload.js'
import { validateBody } from '../middleware/validate.js'
import { createPropertySchema, updatePropertySchema } from '../validators/property.js'

const router = Router()

router.get('/', listProperties)
router.get('/mine', requireAuth, getMyProperties)
router.get('/:id', getPropertyById)
router.post('/', requireAuth, uploadPropertyImages, validateBody(createPropertySchema), createProperty)
router.put('/:id', requireAuth, uploadPropertyImages, validateBody(updatePropertySchema), updateProperty)
router.delete('/:id', requireAuth, deleteProperty)

export default router
