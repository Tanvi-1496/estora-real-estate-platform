import mongoose from 'mongoose'
import { env } from './env.js'

let memoryServerInstance: { stop: () => Promise<boolean> } | null = null

export async function connectDatabase(): Promise<string> {
  if (mongoose.connection.readyState === 1) {
    return 'connected'
  }

  mongoose.set('strictQuery', true)

  if (env.mongodbUri) {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 10000,
    })
    console.log('[db] Connected to MongoDB')
    return 'mongodb'
  }

  if (env.enableInMemoryDb && !env.isProd) {
    const { MongoMemoryServer } = await import('mongodb-memory-server')
    const mem = await MongoMemoryServer.create()
    memoryServerInstance = mem
    await mongoose.connect(mem.getUri())
    console.warn('[db] Connected to ephemeral in-memory MongoDB (ENABLE_IN_MEMORY_DB=true)')
    return 'memory'
  }

  throw new Error(
    'MONGODB_URI is not configured. Set MONGODB_URI in backend/.env to connect to MongoDB Atlas or a local MongoDB instance.'
  )
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
  if (memoryServerInstance) {
    await memoryServerInstance.stop()
    memoryServerInstance = null
  }
}

export function getDatabaseStatus(): string {
  const states: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  }
  return states[mongoose.connection.readyState] || 'unknown'
}
