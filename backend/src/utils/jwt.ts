import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import type { Response } from 'express'
import { env } from '../config/env.js'

export interface JwtPayload {
  sub: string
  role: string
  iat?: number
  exp?: number
}

export function signToken(userId: string, role: string): string {
  return jwt.sign({ sub: userId, role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  })
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, env.jwtSecret) as JwtPayload
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  })
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/',
  })
}

export function createResetToken(): { rawToken: string; hashedToken: string; expiresAt: Date } {
  const rawToken = crypto.randomBytes(32).toString('hex')
  const hashedToken = hashResetToken(rawToken)
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000) // 30 minutes
  return { rawToken, hashedToken, expiresAt }
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}
