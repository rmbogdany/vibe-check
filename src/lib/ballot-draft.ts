/** Someone's in-progress ranking, as option ids. Every function returns a new draft. */
export type BallotDraft = {
  ranked: string[]
  vetoed: string[]
  notes: Record<string, string>
}

export function newDraft(optionIds: string[]): BallotDraft {
  return { ranked: optionIds, vetoed: [], notes: {} }
}

export function moveOption(
  draft: BallotDraft,
  id: string,
  to: number,
): BallotDraft {
  if (!draft.ranked.includes(id) || to < 0 || to >= draft.ranked.length) {
    return draft
  }
  const ranked = draft.ranked.filter((other) => other !== id)
  ranked.splice(to, 0, id)
  return { ...draft, ranked }
}

export function vetoOption(draft: BallotDraft, id: string): BallotDraft {
  if (!draft.ranked.includes(id)) return draft
  return {
    ...draft,
    ranked: draft.ranked.filter((other) => other !== id),
    vetoed: [...draft.vetoed, id],
  }
}

export function restoreOption(draft: BallotDraft, id: string): BallotDraft {
  if (!draft.vetoed.includes(id)) return draft
  return {
    ...draft,
    ranked: [...draft.ranked, id],
    vetoed: draft.vetoed.filter((other) => other !== id),
  }
}
