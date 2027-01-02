/** Scripts run only from this site or with this request's nonce, so injected ones are blocked. */
function contentSecurityPolicy(nonce: string) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'", // drag positions and result bars
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}

export function withSecurityHeaders(response: Response, nonce: string) {
  const secured = new Response(response.body, response)
  const { headers } = secured
  // Poll links are secrets: keep them out of caches and other sites' logs.
  headers.set('Cache-Control', 'no-store')
  // Only the site's name is ever sent, which the cross-site check needs in older browsers.
  headers.set('Referrer-Policy', 'strict-origin')
  headers.set('Cross-Origin-Opener-Policy', 'same-origin')
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Strict-Transport-Security', 'max-age=31536000')
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  // Vite's dev server injects its own inline scripts, which a CSP would block.
  if (import.meta.env.PROD) {
    headers.set('Content-Security-Policy', contentSecurityPolicy(nonce))
  }
  return secured
}
