import { z } from 'zod'

export const ALLOWED_TIME_SLOTS = ['10:00 AM', '11:30 AM', '2:00 PM', '4:30 PM', '6:00 PM'] as const

const todayKey = () => {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const createAppointmentSchema = z.object({
  propertyId: z.string().trim().min(1, 'Property ID is required'),
  guestName: z.string().trim().min(2, 'Full name is required').max(80),
  guestEmail: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')),
  guestPhone: z
    .string()
    .trim()
    .min(7, 'Enter a valid phone number')
    .max(20, 'Phone number is too long')
    .regex(/^[+\d\s()-]{7,20}$/, 'Enter a valid phone number'),
  appointmentDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format')
    .refine((val) => val >= todayKey(), 'Appointment date cannot be in the past'),
  appointmentTime: z.string().trim().min(3, 'Select a viewing time'),
  notes: z.string().trim().max(500).optional().default(''),
})
