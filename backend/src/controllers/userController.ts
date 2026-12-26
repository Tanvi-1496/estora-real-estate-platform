import mongoose from 'mongoose'
import type { Response } from 'express'
import { User } from '../models/User.js'
import { Property } from '../models/Property.js'
import { Appointment } from '../models/Appointment.js'
import type { AuthenticatedRequest } from '../middleware/auth.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { deleteImage, uploadImage } from '../services/imageService.js'
import { setAuthCookie, signToken } from '../utils/jwt.js'

const todayKey = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const getMe = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = await User.findById(req.user!._id)
  if (!user) throw new AppError('User not found.', 404)

  res.status(200).json({
    success: true,
    user: user.toJSON(),
  })
})

export const updateProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = await User.findById(req.user!._id).select('+profileImageFileId')
  if (!user) throw new AppError('User not found.', 404)

  const { fullName, phone, removeAvatar } = req.body as {
    fullName?: string
    phone?: string
    removeAvatar?: boolean
  }

  if (fullName !== undefined) user.fullName = fullName
  if (phone !== undefined) user.phone = phone

  if (removeAvatar && user.profileImageFileId) {
    await deleteImage(user.profileImageFileId)
    user.profileImage = ''
    user.profileImageFileId = undefined
  } else if (removeAvatar) {
    user.profileImage = ''
  }

  if (req.file) {
    const uploaded = await uploadImage(req.file, 'estora/avatars')
    const oldFileId = user.profileImageFileId
    user.profileImage = uploaded.url
    user.profileImageFileId = uploaded.fileId
    if (oldFileId) {
      await deleteImage(oldFileId)
    }
  }

  await user.save()

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: user.toJSON(),
  })
})

export const changePassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body as {
    currentPassword: string
    newPassword: string
  }

  const user = await User.findById(req.user!._id).select('+password')
  if (!user) throw new AppError('User not found.', 404)

  const matches = await user.comparePassword(currentPassword)
  if (!matches) {
    throw new AppError('Current password is incorrect.', 401)
  }

  if (currentPassword === newPassword) {
    throw new AppError('New password must be different from your current password.', 400)
  }

  user.password = newPassword
  await user.save()

  const newToken = signToken(user._id.toString(), user.role)
  setAuthCookie(res, newToken)

  res.status(200).json({
    success: true,
    message: 'Password changed successfully.',
    token: newToken,
  })
})

export const getFavorites = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = await User.findById(req.user!._id).populate({
    path: 'favorites',
    populate: { path: 'owner', select: 'fullName email phone profileImage' },
  })
  if (!user) throw new AppError('User not found.', 404)

  res.status(200).json({
    success: true,
    favorites: user.favorites,
  })
})

export const addFavorite = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const propertyId = String(req.params.propertyId)
  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    throw new AppError('Invalid property ID.', 400)
  }

  const property = await Property.findById(propertyId)
  if (!property) {
    throw new AppError('Property not found.', 404)
  }

  const user = await User.findByIdAndUpdate(
    req.user!._id,
    { $addToSet: { favorites: property._id } },
    { returnDocument: 'after' }
  )

  res.status(200).json({
    success: true,
    message: 'Property added to saved list.',
    favoriteIds: user?.favorites.map((id) => id.toString()) || [],
  })
})

export const removeFavorite = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const propertyId = String(req.params.propertyId)
  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    throw new AppError('Invalid property ID.', 400)
  }

  const user = await User.findByIdAndUpdate(
    req.user!._id,
    { $pull: { favorites: new mongoose.Types.ObjectId(propertyId) } },
    { returnDocument: 'after' }
  )

  res.status(200).json({
    success: true,
    message: 'Property removed from saved list.',
    favoriteIds: user?.favorites.map((id) => id.toString()) || [],
  })
})

export const getDashboardSummary = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!._id
  const email = req.user!.email
  const today = todayKey()

  const [ownedListings, appointments, userDoc] = await Promise.all([
    Property.find({ owner: userId }).sort({ createdAt: -1 }),
    Appointment.find({ $or: [{ user: userId }, { guestEmail: email }] })
      .populate('property', 'title location price listingType images propertyType')
      .sort({ appointmentDate: -1, createdAt: -1 }),
    User.findById(userId).populate('favorites'),
  ])

  const activeListings = ownedListings.filter((p) => p.status === 'active').length
  const upcomingAppointments = appointments.filter(
    (a) => a.appointmentDate >= today && a.status !== 'cancelled'
  ).length
  const completedAppointments = appointments.filter(
    (a) => a.appointmentDate < today && a.status === 'confirmed'
  ).length

  const activity = [
    ...appointments.slice(0, 5).map((a) => ({
      id: `apt-${a._id}`,
      type: 'appointment' as const,
      title: `${a.status.charAt(0).toUpperCase() + a.status.slice(1)} viewing · ${a.appointmentDate}`,
      subtitle: (a.property as { title?: string } | null)?.title || 'Property viewing',
      date: a.createdAt,
    })),
    ...ownedListings.slice(0, 5).map((p) => ({
      id: `prop-${p._id}`,
      type: 'listing' as const,
      title: `Listed · ${p.title}`,
      subtitle: `${p.location.locality}, ${p.location.city}`,
      date: p.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 8)

  res.status(200).json({
    success: true,
    stats: {
      totalListings: ownedListings.length,
      activeListings,
      upcomingAppointments,
      completedAppointments,
      savedProperties: userDoc?.favorites?.length || 0,
    },
    recentActivity: activity,
    listings: ownedListings,
    appointments,
    favorites: userDoc?.favorites || [],
  })
})
