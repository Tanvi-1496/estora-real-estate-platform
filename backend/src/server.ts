import { createApp } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/db.js'
import { env } from './config/env.js'
import { seedDatabaseIfEmpty } from './jobs/seedData.js'

async function start() {
  const mode = await connectDatabase()

  // When running with ephemeral in-memory dev DB, automatically seed the ESTORA sample catalogue
  if (mode === 'memory') {
    await seedDatabaseIfEmpty()
  }

  const app = createApp()
  const server = app.listen(env.port, () => {
    console.log(`[server] ESTORA API listening on http://localhost:${env.port} (${env.nodeEnv})`)
  })

  const shutdown = async (signal: string) => {
    console.log(`[server] Received ${signal}, shutting down gracefully...`)
    server.close(async () => {
      await disconnectDatabase()
      process.exit(0)
    })
  }

  process.on('SIGTERM', () => void shutdown('SIGTERM'))
  process.on('SIGINT', () => void shutdown('SIGINT'))
}

start().catch((err) => {
  console.error('[server] Fatal startup error:', err)
  process.exit(1)
})
