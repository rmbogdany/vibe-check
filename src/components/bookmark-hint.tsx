import { useHydrated } from '@tanstack/react-router'
import { bookmarkShortcut } from '#/lib/bookmark-hint'

/** Shows this computer's bookmark shortcut, which only the browser knows. */
export function BookmarkHint({ className = '' }: { className?: string }) {
  const shortcut = useHydrated() ? bookmarkShortcut(navigator) : null
  if (!shortcut) return null
  return (
    <p className={className}>
      Press{' '}
      <kbd className="rounded-md border border-control bg-field px-2 py-0.5 font-sans font-semibold whitespace-nowrap text-text">
        {shortcut}
      </kbd>{' '}
      to bookmark
    </p>
  )
}
