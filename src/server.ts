import handler from '@tanstack/react-start/server-entry'
import { NONCE_HEADER } from './lib/nonce'
import { deleteExpiredPolls } from './server/poll-store'
import { withSecurityHeaders } from './server/security-headers'

export default {
  async fetch(request) {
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
