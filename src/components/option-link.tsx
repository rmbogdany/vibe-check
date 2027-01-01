import { ExternalLink } from 'lucide-react'
import type { PollOption } from '#/lib/polls'

export function OptionLink({ option }: { option: PollOption }) {
  if (!option.url) return null
  return (
    <a
      href={option.url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand underline underline-offset-4"
    >
      View link
      <span className="sr-only"> for {option.label} (opens in a new tab)</span>
      <ExternalLink aria-hidden className="size-3.5" />
    </a>
  )
}
