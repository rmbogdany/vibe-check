import { createIsomorphicFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'

/** How server.ts passes each request's CSP nonce to the router. */
export const NONCE_HEADER = 'x-csp-nonce'

export const getNonce = createIsomorphicFn()
  .server(() => getRequestHeader(NONCE_HEADER))
  .client(() => undefined)
