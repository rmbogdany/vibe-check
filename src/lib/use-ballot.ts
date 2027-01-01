import { useEffect, useState } from 'react'
import { newDraft } from './ballot-draft'
import type { BallotDraft } from './ballot-draft'
import { readStored, writeStored } from './storage'

type SavedBallot = {
  /** Identifies this response, so a retried send isn't counted twice. */
  id: string
  draft: BallotDraft
  name: string
  sent: boolean
}

/** Rejects a stored ballot that no longer lines up with the poll's options. */
export function isSavedBallot(
  value: unknown,
  optionIds: string[],
): value is SavedBallot {
  const saved = value as Partial<SavedBallot> | null
  const draft = saved?.draft
  if (!Array.isArray(draft?.ranked) || !Array.isArray(draft.vetoed)) {
    return false
  }
  const placed = [...draft.ranked, ...draft.vetoed].sort()
  return (
    typeof saved?.id === 'string' &&
    typeof saved.name === 'string' &&
    typeof saved.sent === 'boolean' &&
    draft.notes instanceof Object &&
    placed.join() === [...optionIds].sort().join()
  )
}

/** A ballot that survives a refresh, or a detour back to the group chat. */
export function useBallot(shareToken: string, optionIds: string[]) {
  const key = `vibe-check:ballot:${shareToken}`
  const blank = (): SavedBallot => ({
    id: crypto.randomUUID(),
    draft: newDraft(optionIds),
    name: '',
    sent: false,
  })
  const [ballot, setBallot] = useState(blank)

  // Storage doesn't exist on the server, so read it only after the first render.
  // A poll's options never change, so the key is the only dependency.
  useEffect(() => {
    const saved = readStored(key)
    if (isSavedBallot(saved, optionIds)) setBallot(saved)
  }, [key])

  const update = (changes: Partial<SavedBallot>) => {
    const next = { ...ballot, ...changes }
    setBallot(next)
    writeStored(key, next)
  }

  return { ballot, update, reset: () => update(blank()) }
}
