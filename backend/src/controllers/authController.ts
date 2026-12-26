import type { Request, Response } from 'express'
import { User } from '../models/User.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { clearAuthCookie, createResetToken, hashResetToken, setAuthCookie, signToken } from '../utils/jwt.js'
import { sendPasswordResetEmail } from '../services/emailService.js'

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { fullName, email, phone, password } = req.body as {
    fullName: string
    email: string
    phone?: string
    password: string
  }

  const existing = await User.findOne({ email })
  if (existing) {
    throw new AppError('An account with this email already exists.', 409)
  }

  const user = await User.create({
    fullName,
    email,
    phone: phone || '',
    password,
  })

  const token = signToken(user._id.toString(), user.role)
  setAuthCookie(res, token)

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toJSON(),
  })
})

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string }

  const user = await User.findOne({ email }).select('+password')
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401)
  }

  const token = signToken(user._id.toString(), user.role)
  setAuthCookie(res, token)

  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: user.toJSON(),
  })
})

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  clearAuthCookie(res)
  res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  })
})

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body as { email: string }

  const user = await User.findOne({ email }).select('+passwordResetToken +passwordResetExpires')
  let devResetToken: string | undefined
  let emailSent = false

  if (user) {
    const { rawToken, hashedToken, expiresAt } = createResetToken()
    user.passwordResetToken = hashedToken
    user.passwordResetExpires = expiresAt
    await user.save({ validateBeforeSave: false })

    const resetUrl = `${env.frontendUrl}/reset-password?token=${rawToken}`
    const mailResult = await sendPasswordResetEmail(user.email, user.fullName, resetUrl)
    emailSent = mailResult.sent

    // Only expose token in test/non-prod when SMTP is unconfigured so developers can verify reset flows
    if (!env.isProd && !emailSent) {
      devResetToken = rawToken
    }
  }

  res.status(200).json({
    success: true,
    message: 'If an account exists with that email, a password reset link has been sent.',
    emailSent,
    ...(devResetToken ? { devResetToken } : {}),
  })
})

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token, password } = req.body as { token: string; password: string }
  const hashedToken = hashResetToken(token)

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: new Date() },
  }).select('+password +passwordResetToken +passwordResetExpires')

  if (!user) {
    throw new AppError('Password reset token is invalid or has expired.', 400)
  }

  user.password = password
  user.passwordResetToken = undefined
  user.passwordResetExpires = undefined
  await user.save()

  const newAuthToken = signToken(user._id.toString(), user.role)
  setAuthCookie(res, newAuthToken)

  res.status(200).json({
    success: true,
    message: 'Password updated successfully. You can now sign in with your new password.',
    token: newAuthToken,
    user: user.toJSON(),
  })
})
