import dotenv from 'dotenv'
import path from 'node:path'

dotenv.config({ path: path.resolve(process.cwd(), '.env') })

const nodeEnv = process.env.NODE_ENV || 'development'
const isProd = nodeEnv === 'production'

const jwtSecret = process.env.JWT_SECRET || (isProd ? '' : 'estora-dev-only-change-in-production-secret-key-32ch')
if (isProd && (!jwtSecret || jwtSecret.length < 24)) {
  throw new Error('JWT_SECRET must be set to a strong secret (at least 24 chars) in production.')
}

export const env = {
  nodeEnv,
  isProd,
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT || 5000),
  mongodbUri: process.env.MONGODB_URI || '',
  enableInMemoryDb: process.env.ENABLE_IN_MEMORY_DB === 'true',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.AUTH_COOKIE_NAME || 'estora_token',
  clientOrigins: (process.env.CLIENT_URL || 'http://localhost:8443,http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  frontendUrl: (process.env.FRONTEND_URL || 'http://localhost:8443').replace(/\/$/, ''),
  imagekit: {
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY || '',
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY || '',
    urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT || '',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'ESTORA <noreply@estora.in>',
  },
  ai: {
    enabled: process.env.ENABLE_AI_HUB !== 'false',
    firecrawlApiKey: process.env.FIRECRAWL_API_KEY || '',
    firecrawlBaseUrl: (process.env.FIRECRAWL_BASE_URL || 'https://api.firecrawl.dev/v1').replace(/\/$/, ''),
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },
}

export const isImageKitConfigured = () =>
  Boolean(env.imagekit.publicKey && env.imagekit.privateKey && env.imagekit.urlEndpoint)

export const isSmtpConfigured = () =>
  Boolean(env.smtp.host && env.smtp.user && env.smtp.pass)

export const isFirecrawlConfigured = () => Boolean(env.ai.firecrawlApiKey)

export const isAiModelConfigured = () => Boolean(env.ai.geminiApiKey || env.ai.openaiApiKey)
