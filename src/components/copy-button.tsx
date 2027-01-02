import { Check, Copy } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import type { ShareStatus } from '#/lib/use-share'
import { Button } from './button'

export function CopyButton({
  status,
  children,
  ...props
}: ComponentProps<typeof Button> & { status: ShareStatus }) {
  const Icon = status === 'copied' ? Check : Copy
  return (
    <Button {...props}>
      <Icon aria-hidden className="size-4" />
      {status === 'copied' ? 'Copied' : children}
    </Button>
  )
}

/** Tells screen readers a copy worked, and everyone what to do if it was blocked. */
export function CopyStatus({
  status,
  copied,
  blocked,
}: {
  status: ShareStatus
  copied: string
  blocked: ReactNode
}) {
  return (
    <p role="status" className="text-sm">
      {status === 'copied' && <span className="sr-only">{copied}</span>}
      {status === 'blocked' && <span className="mt-3 block">{blocked}</span>}
    </p>
  )
}
