import { defineConfig } from 'vitest/config'

// Separate from vite.config.ts so unit tests don't start the Workers runtime.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { include: ['src/**/*.test.ts'] },
})
