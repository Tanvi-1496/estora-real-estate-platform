import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    testTimeout: 30000,
    hookTimeout: 480000,
    fileParallelism: false,
    include: ['tests/**/*.test.ts'],
  },
})
