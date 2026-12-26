import { Router } from 'express'
import {
  cancelAppointment,
  createGuestAppointment,
  createUserAppointment,
  getAppointmentById,
  getMyAppointments,
} from '../controllers/appointmentController.js'
import { requireAuth } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { createAppointmentSchema } from '../validators/appointment.js'

const router = Router()

router.post('/guest', validateBody(createAppointmentSchema), createGuestAppointment)
router.post('/', requireAuth, validateBody(createAppointmentSchema), createUserAppointment)
router.get('/my', requireAuth, getMyAppointments)
router.get('/:id', requireAuth, getAppointmentById)
router.patch('/:id/cancel', requireAuth, cancelAppointment)

export default router
