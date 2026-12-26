import { connectDatabase, disconnectDatabase } from '../config/db.js'
import { seedDatabaseIfEmpty } from './seedData.js'

async function run() {
  try {
    await connectDatabase()
    const result = await seedDatabaseIfEmpty()
    if (result.seeded) {
      console.log(`Seed complete: inserted ${result.count} properties.`)
    } else {
      console.log(`Database already has ${result.count} properties. Skipping seed.`)
    }
  } finally {
    await disconnectDatabase()
  }
}

run().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
