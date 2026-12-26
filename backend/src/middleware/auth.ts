import type { NextFunction, Request, Response } from 'express'
import type { IUser } from '../models/User.js'
import { User } from '../models/User.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'
import { verifyToken } from '../utils/jwt.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export interface AuthenticatedRequest extends Request {
  user?: IUser
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim()
  }
  const cookieToken = req.cookies?.[env.cookieName]
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken
  }
  return null
}

export const requireAuth = asyncHandler(async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
  const token = extractToken(req)
  if (!token) {
    throw new AppError('Authentication required. Please sign in.', 401)
  }

  let payload
  try {
    payload = verifyToken(token)
  } catch {
    throw new AppError('Invalid or expired session token. Please sign in again.', 401)
  }

  const user = await User.findById(payload.sub).select('+passwordChangedAt')
  if (!user) {
    throw new AppError('The account associated with this token no longer exists.', 401)
  }

  if (user.passwordChangedAt && payload.iat) {
    const changedTimestamp = Math.floor(user.passwordChangedAt.getTime() / 1000)
    if (payload.iat < changedTimestamp) {
      throw new AppError('Password was recently changed. Please sign in again.', 401)
    }
  }

  req.user = user
  next()
})

export const optionalAuth = asyncHandler(async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
  const token = extractToken(req)
  if (!token) {
    next()
    return
  }

  try {
    const payload = verifyToken(token)
    const user = await User.findById(payload.sub)
    if (user) {
      req.user = user
    }
  } catch {
    // Ignore invalid tokens for optional auth routes
  }
  next()
})

export const requireRole = (...roles: Array<'user' | 'admin'>) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401))
      return
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError('You do not have permission to perform this action.', 403))
      return
    }
    next()
  }
}
