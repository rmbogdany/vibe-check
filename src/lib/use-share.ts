import { useHydrated } from '@tanstack/react-router'
import { useState } from 'react'

export type ShareStatus = 'idle' | 'copied' | 'blocked'

/** Copies text, or opens the device's share sheet where there is one. */
export function useShare(data: {
  title?: string
  text?: string
  url?: string
}) {
  const hydrated = useHydrated()
  const content = data.url ?? data.text ?? ''
  const [last, setLast] = useState<{ content: string; status: ShareStatus }>()
  // "Copied" stops being true when there's something new to copy.
  const status = last?.content === content ? last.status : 'idle'
  const canShare = hydrated && 'share' in navigator

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setLast({ content, status: 'copied' })
    } catch {
      setLast({ content, status: 'blocked' })
    }
  }

  const share = async () => {
    try {
      await navigator.share(data)
    } catch (error) {
      const cancelled =
        error instanceof DOMException && error.name === 'AbortError'
      if (!cancelled) await copy()
    }
  }

  return { status, canShare, copy, share }
}
