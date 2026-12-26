import mongoose, { Schema, type Document, type Types } from 'mongoose'

export const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'cancelled'] as const
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number]

export interface IAppointment extends Document {
  _id: Types.ObjectId
  property: Types.ObjectId
  user?: Types.ObjectId | null
  guestName: string
  guestEmail: string
  guestPhone: string
  appointmentDate: string
  appointmentTime: string
  notes?: string
  status: AppointmentStatus
  createdAt: Date
  updatedAt: Date
}

const appointmentSchema = new Schema<IAppointment>(
  {
    property: {
      type: Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    guestName: {
      type: String,
      required: [true, 'Guest name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    guestEmail: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
      index: true,
    },
    guestPhone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      minlength: [7, 'Enter a valid phone number'],
      maxlength: [20, 'Phone number is too long'],
    },
    appointmentDate: {
      type: String,
      required: [true, 'Appointment date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format'],
    },
    appointmentTime: {
      type: String,
      required: [true, 'Appointment time is required'],
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: APPOINTMENT_STATUSES,
      default: 'pending',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v
        return ret
      },
    },
  }
)

appointmentSchema.index({ user: 1, appointmentDate: -1 })
appointmentSchema.index({ guestEmail: 1, appointmentDate: -1 })
appointmentSchema.index({ property: 1, appointmentDate: 1 })

export const Appointment: mongoose.Model<IAppointment> =
  (mongoose.models.Appointment as mongoose.Model<IAppointment> | undefined) ||
  mongoose.model<IAppointment>('Appointment', appointmentSchema)
