import { zodResolver } from '@hookform/resolvers/zod'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import type { Appointment, Property } from '../../types'
import { useAuth } from '../../context/AuthContext'
import { appointmentService } from '../../services/appointmentService'
import { Modal } from '../common/Modal'
import { TIME_SLOTS, ui } from '../../utils/constants'
import { extractApiError, formatDisplayDate, formatLocation, getTomorrowDateKey } from '../../utils/formatters'

const bookingSchema = z.object({
  appointmentDate: z.string().min(1, 'Select a viewing date'),
  appointmentTime: z.string().min(1, 'Select a time slot'),
  guestName: z.string().trim().min(2, 'Enter your full name'),
  guestEmail: z.string().trim().pipe(z.email('Enter a valid email address')),
  guestPhone: z.string().trim().min(7, 'Enter a valid phone number'),
  notes: z.string().max(500).optional(),
})

type BookingFormValues = z.infer<typeof bookingSchema>

interface BookingModalProps {
  property: Property
  initialContact?: { name: string; email: string; phone: string }
  onClose: () => void
}

export function BookingModal({ property, initialContact, onClose }: BookingModalProps) {
  const { user, isAuthenticated } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [confirmed, setConfirmed] = useState<{ appointment: Appointment; emailSent: boolean } | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      appointmentDate: getTomorrowDateKey(),
      appointmentTime: '',
      guestName: initialContact?.name || user?.fullName || '',
      guestEmail: initialContact?.email || user?.email || '',
      guestPhone: initialContact?.phone || user?.phone || '',
      notes: '',
    },
  })

  async function onSubmit(values: BookingFormValues) {
    setSubmitting(true)
    try {
      const payload = {
        propertyId: property._id,
        ...values,
      }
      const res = isAuthenticated
        ? await appointmentService.createAuthenticated(payload)
        : await appointmentService.createGuest(payload)
      setConfirmed({ appointment: res.appointment, emailSent: res.emailSent })
      toast.success('Viewing appointment requested!')
    } catch (error) {
      toast.error(extractApiError(error, 'Could not schedule viewing.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (confirmed) {
    return (
      <Modal title="Viewing requested" close={onClose}>
        <div className="grid gap-3">
          <span className="w-fit rounded-full bg-[#e4f1e8] p-3 text-forest">
            <Check className="size-6" />
          </span>
          <p className="font-semibold text-forest">
            {property.title} · {formatDisplayDate(confirmed.appointment.appointmentDate)} at{' '}
            {confirmed.appointment.appointmentTime} IST
          </p>
          <p className="text-sm text-muted">
            Status: <span className="font-semibold capitalize text-forest">{confirmed.appointment.status}</span>
          </p>
          <p className="text-muted">
            {confirmed.emailSent
              ? 'A confirmation email has been sent to your inbox.'
              : 'Your request is saved in our database. Email notifications are sent when SMTP is configured on the server.'}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {isAuthenticated && (
              <Link className={ui.secondary} to="/dashboard/appointments" onClick={onClose}>
                My appointments
              </Link>
            )}
            <button type="button" className={ui.primary} onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal title="Schedule a viewing" close={onClose}>
      <p className="mb-4 text-muted">
        {property.title} · {formatLocation(property)}
      </p>
      <form className="grid gap-3" onSubmit={handleSubmit(onSubmit)}>
        <label className="grid gap-1.5 font-medium">
          <span>Viewing date</span>
          <input type="date" min={getTomorrowDateKey()} className={ui.field} {...register('appointmentDate')} />
          {errors.appointmentDate && <span className="text-xs text-red-700">{errors.appointmentDate.message}</span>}
        </label>

        <label className="grid gap-1.5 font-medium">
          <span>Time slot · IST</span>
          <select className={ui.field} {...register('appointmentTime')}>
            <option value="">Select a time slot</option>
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
          {errors.appointmentTime && <span className="text-xs text-red-700">{errors.appointmentTime.message}</span>}
        </label>

        <label className="grid gap-1.5 font-medium">
          <span>Full name</span>
          <input className={ui.field} {...register('guestName')} />
          {errors.guestName && <span className="text-xs text-red-700">{errors.guestName.message}</span>}
        </label>

        <label className="grid gap-1.5 font-medium">
          <span>Email</span>
          <input type="email" className={ui.field} {...register('guestEmail')} />
          {errors.guestEmail && <span className="text-xs text-red-700">{errors.guestEmail.message}</span>}
        </label>

        <label className="grid gap-1.5 font-medium">
          <span>Phone number</span>
          <input type="tel" className={ui.field} {...register('guestPhone')} />
          {errors.guestPhone && <span className="text-xs text-red-700">{errors.guestPhone.message}</span>}
        </label>

        <label className="grid gap-1.5 font-medium">
          <span>Notes (optional)</span>
          <textarea className={`${ui.field} min-h-20`} placeholder="Any questions or preferred access details" {...register('notes')} />
        </label>

        <button type="submit" className={ui.primary} disabled={submitting}>
          {submitting ? 'Booking…' : 'Confirm booking'}
        </button>
      </form>
    </Modal>
  )
}

export default BookingModal
