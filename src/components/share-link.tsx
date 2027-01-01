import { useHydrated } from '@tanstack/react-router'
import { Check, Copy, Share2 } from 'lucide-react'
import { useId } from 'react'
import { useShare } from '#/lib/use-share'
import { Button } from './button'

export function ShareLink({ path, title }: { path: string; title: string }) {
  const id = useId()
  // The server can't be sure of the public address, so finish the link in the browser.
  const url = useHydrated() ? new URL(path, window.location.origin).href : path
  const { status, canShare, copy, share } = useShare({ title, url })

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        Link for the group
      </label>
      <input
        id={id}
        readOnly
        value={url}
        onFocus={(event) => event.target.select()}
        className="min-h-12 w-full rounded-field border border-control bg-field px-4 text-base text-ellipsis"
      />
      <div className="mt-3 flex gap-3">
        <Button
          variant={canShare ? 'secondary' : 'primary'}
          className="flex-1"
          onClick={copy}
        >
          {status === 'copied' ? (
            <Check aria-hidden className="size-4" />
          ) : (
            <Copy aria-hidden className="size-4" />
          )}
          {status === 'copied' ? 'Copied' : 'Copy link'}
        </Button>
        {canShare && (
          <Button variant="primary" className="flex-1" onClick={share}>
            <Share2 aria-hidden className="size-4" /> Share
          </Button>
        )}
      </div>
      <p role="status" className="text-sm text-muted">
        {status === 'copied' && <span className="sr-only">Link copied.</span>}
        {status === 'blocked' && (
          <span className="mt-2 block">
            Your browser blocked copying. Tap the link to select it, then copy
            it yourself.
          </span>
        )}
      </p>
    </div>
  )
}
