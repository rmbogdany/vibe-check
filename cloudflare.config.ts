import { bindings, defineConfig, triggers } from 'cf/config'
import packageJson from './package.json' with { type: 'json' }

export default defineConfig({
  worker: {
    name: 'vibe-check',
    domains: ['vibes.rachaelbogdany.com'],
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: './src/server.ts',
    env: {
      DB: bindings.d1({
        name: 'vibe-check',
        id: packageJson.config.databaseId,
      }),
      // Per visitor, per minute. Nobody writes polls faster than this by hand.
      CREATE_LIMITER: bindings.rateLimit({
        namespace: '4201',
        simple: { limit: 2, period: 60 },
      }),
      // Looser, because a group voting together may share one Wi-Fi address.
      RESPOND_LIMITER: bindings.rateLimit({
        namespace: '4202',
        simple: { limit: 10, period: 60 },
      }),
    },
    // Daily at 03:00 UTC: delete polls past their expiry date.
    triggers: [triggers.scheduled({ schedule: '0 3 * * *' })],
  },
})
