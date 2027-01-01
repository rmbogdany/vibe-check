import { useHydrated } from '@tanstack/react-router'
import { useState } from 'react'

/** Copies text, or opens the device's share sheet where there is one. */
export function useShare(data: {
  title?: string
  text?: string
  url?: string
}) {
  const hydrated = useHydrated()
  const [status, setStatus] = useState<'idle' | 'copied' | 'blocked'>('idle')
  const canShare = hydrated && 'share' in navigator

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(data.url ?? data.text ?? '')
      setStatus('copied')
    } catch {
      setStatus('blocked')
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
