import handler from '@tanstack/react-start/server-entry'
import { NONCE_HEADER } from './lib/nonce'
import { deleteExpiredPolls } from './server/poll-store'
import { withSecurityHeaders } from './server/security-headers'

export default {
  async fetch(request, env) {
    // Builds replace DEV with false and drop this, so the debug page is never deployed.
    if (import.meta.env.DEV && new URL(request.url).pathname === '/debug') {
      const { debugPage } = await import('./debug/debug-page')
      return debugPage(env.DB)
    }
    const nonce = crypto.randomUUID()
    const headers = new Headers(request.headers)
    headers.set(NONCE_HEADER, nonce) // overwrites anything the visitor sent
    const response = await handler.fetch(new Request(request, { headers }))
    return withSecurityHeaders(response, nonce)
  },
  async scheduled(_controller, env) {
    await deleteExpiredPolls(env.DB)
  },
} satisfies ExportedHandler<Env>
