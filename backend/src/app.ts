import path from 'node:path'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import morgan from 'morgan'
import { env, isAiModelConfigured, isFirecrawlConfigured, isImageKitConfigured, isSmtpConfigured } from './config/env.js'
import { getDatabaseStatus } from './config/db.js'
import { apiLimiter } from './middleware/rateLimiter.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import authRoutes from './routes/authRoutes.js'
import userRoutes from './routes/userRoutes.js'
import propertyRoutes from './routes/propertyRoutes.js'
import appointmentRoutes from './routes/appointmentRoutes.js'
import aiRoutes from './routes/aiRoutes.js'

export function createApp() {
  const app = express()

  app.set('trust proxy', 1)

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  )

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true)
          return
        }
        const allowed = env.clientOrigins.includes(origin) || (!env.isProd && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin))
        if (allowed) {
          callback(null, true)
        } else {
          callback(new Error(`CORS policy does not allow origin: ${origin}`))
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  )

  if (!env.isTest) {
    app.use(morgan(env.isProd ? 'combined' : 'dev'))
  }

  app.use(cookieParser())
  app.use(express.json({ limit: '2mb' }))
  app.use(express.urlencoded({ extended: true, limit: '2mb' }))

  // Serve local upload fallback images in development
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')))

  app.use('/api', apiLimiter)

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'ESTORA API',
      status: 'ok',
      environment: env.nodeEnv,
      database: getDatabaseStatus(),
      integrations: {
        imagekit: isImageKitConfigured(),
        smtp: isSmtpConfigured(),
        firecrawl: isFirecrawlConfigured(),
        aiModel: isAiModelConfigured(),
      },
      timestamp: new Date().toISOString(),
    })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/users', userRoutes)
  app.use('/api/properties', propertyRoutes)
  app.use('/api/appointments', appointmentRoutes)
  app.use('/api/ai', aiRoutes)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
