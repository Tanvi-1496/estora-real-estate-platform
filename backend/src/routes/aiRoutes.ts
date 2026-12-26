import { Router } from 'express'
import { discover, getAiStatus } from '../controllers/aiController.js'
import { aiLimiter } from '../middleware/rateLimiter.js'
import { validateBody } from '../middleware/validate.js'
import { aiDiscoverSchema } from '../validators/ai.js'

const router = Router()

router.get('/status', getAiStatus)
router.post('/discover', aiLimiter, validateBody(aiDiscoverSchema), discover)

export default router
