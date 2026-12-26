import mongoose from 'mongoose'
import type { Request, Response } from 'express'
import { Appointment } from '../models/Appointment.js'
import { Property } from '../models/Property.js'
import type { AuthenticatedRequest } from '../middleware/auth.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendAppointmentConfirmationEmail } from '../services/emailService.js'

async function createBooking(
  req: Request & AuthenticatedRequest,
  res: Response,
  userId: mongoose.Types.ObjectId | null
) {
  const { propertyId, guestName, guestEmail, guestPhone, appointmentDate, appointmentTime, notes } =
    req.body as {
      propertyId: string
      guestName: string
      guestEmail: string
      guestPhone: string
      appointmentDate: string
      appointmentTime: string
      notes?: string
    }

  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    throw new AppError('Invalid property ID.', 400)
  }

  const property = await Property.findById(propertyId)
  if (!property) {
    throw new AppError('Property not found.', 404)
  }

  const appointment = await Appointment.create({
    property: property._id,
    user: userId,
    guestName,
    guestEmail,
    guestPhone,
    appointmentDate,
    appointmentTime,
    notes: notes || '',
    status: 'pending',
  })

  const emailResult = await sendAppointmentConfirmationEmail({
    email: guestEmail,
    guestName,
    propertyTitle: property.title,
    propertyAddress: property.location.address,
    appointmentDate,
    appointmentTime,
    status: appointment.status,
  })

  const populated = await appointment.populate('property', 'title location price listingType images propertyType')

  res.status(201).json({
    success: true,
    message: 'Viewing appointment requested successfully.',
    emailSent: emailResult.sent,
    appointment: populated,
  })
}

export const createGuestAppointment = asyncHandler(async (req: Request, res: Response) => {
  await createBooking(req, res, null)
})

export const createUserAppointment = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  await createBooking(req, res, req.user!._id)
})

export const getMyAppointments = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const appointments = await Appointment.find({
    $or: [{ user: req.user!._id }, { guestEmail: req.user!.email }],
  })
    .populate('property', 'title location price listingType images propertyType')
    .sort({ appointmentDate: -1, createdAt: -1 })

  res.status(200).json({
    success: true,
    appointments,
  })
})

export const getAppointmentById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id)
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid appointment ID.', 400)
  }

  const appointment = await Appointment.findById(id).populate(
    'property',
    'title location price listingType images propertyType owner'
  )
  if (!appointment) {
    throw new AppError('Appointment not found.', 404)
  }

  const currentUserId = req.user!._id.toString()
  const isBooker =
    appointment.user?.toString() === currentUserId ||
    appointment.guestEmail.toLowerCase() === req.user!.email.toLowerCase()
  const propertyOwner = (appointment.property as { owner?: mongoose.Types.ObjectId } | null)?.owner?.toString()
  const isPropertyOwner = propertyOwner === currentUserId

  if (!isBooker && !isPropertyOwner && req.user!.role !== 'admin') {
    throw new AppError('You do not have permission to view this appointment.', 403)
  }

  res.status(200).json({
    success: true,
    appointment,
  })
})

export const cancelAppointment = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id)
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid appointment ID.', 400)
  }

  const appointment = await Appointment.findById(id).populate('property', 'owner title location price listingType images')
  if (!appointment) {
    throw new AppError('Appointment not found.', 404)
  }

  const currentUserId = req.user!._id.toString()
  const isBooker =
    appointment.user?.toString() === currentUserId ||
    appointment.guestEmail.toLowerCase() === req.user!.email.toLowerCase()
  const propertyOwner = (appointment.property as { owner?: mongoose.Types.ObjectId } | null)?.owner?.toString()
  const isPropertyOwner = propertyOwner === currentUserId

  if (!isBooker && !isPropertyOwner && req.user!.role !== 'admin') {
    throw new AppError('You do not have permission to cancel this appointment.', 403)
  }

  if (appointment.status === 'cancelled') {
    throw new AppError('This appointment is already cancelled.', 400)
  }

  appointment.status = 'cancelled'
  await appointment.save()

  res.status(200).json({
    success: true,
    message: 'Appointment cancelled successfully.',
    appointment,
  })
})
