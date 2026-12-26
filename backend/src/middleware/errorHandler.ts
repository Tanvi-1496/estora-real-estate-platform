import type { NextFunction, Request, Response } from 'express'
import multer from 'multer'
import mongoose from 'mongoose'
import { ZodError } from 'zod'
import { AppError } from '../utils/AppError.js'
import { env } from '../config/env.js'

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404))
}

export function errorHandler(
  err: Error & { statusCode?: number; code?: number | string; keyValue?: Record<string, unknown>; errors?: Record<string, { message: string }> },
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  let statusCode = err.statusCode || 500
  let message = err.message || 'Internal server error'
  let details: unknown = undefined

  if (err instanceof AppError) {
    statusCode = err.statusCode
    message = err.message
    details = err.details
  } else if (err instanceof ZodError) {
    statusCode = 400
    message = err.issues[0]?.message || 'Validation failed'
    details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }))
  } else if (err instanceof multer.MulterError) {
    statusCode = 400
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Image file size must not exceed 5 MB.'
    } else if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Maximum of 4 images allowed per property.'
    } else {
      message = err.message
    }
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400
    message = `Invalid identifier format for ${err.path}.`
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400
    const messages = Object.values(err.errors).map((e) => e.message)
    message = messages[0] || 'Database validation failed.'
    details = messages
  } else if (err.code === 11000 && err.keyValue) {
    statusCode = 409
    const field = Object.keys(err.keyValue)[0] || 'field'
    message = `An account or record with this ${field} already exists.`
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401
    message = 'Invalid or expired authentication token.'
  }

  if (statusCode >= 500 && !env.isTest) {
    console.error('[error]', err)
  }

  res.status(statusCode).json({
    success: false,
    message: env.isProd && statusCode >= 500 ? 'Something went wrong. Please try again later.' : message,
    ...(details !== undefined ? { details } : {}),
    ...(!env.isProd && statusCode >= 500 ? { stack: err.stack } : {}),
  })
}
