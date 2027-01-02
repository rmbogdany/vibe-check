import { defineConfig } from '@playwright/test'

const baseURL = 'http://localhost:4173'

/** Runs against a production build, in the Chrome that's already installed. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  timeout: 20_000,
  use: { baseURL, channel: 'chrome' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: baseURL,
    timeout: 120_000,
  },
})
