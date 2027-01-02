/** Types and limits shared by the browser and the server. */

export const LIMITS = {
  minOptions: 2,
  maxOptions: 15,
  title: 200,
  pollNote: 140,
  label: 200,
  description: 200,
  url: 500,
  name: 80,
  choiceNote: 300,
  responses: 200,
} as const

export const DAY_MS = 86_400_000
export const RETENTION_DAYS = 30

export type PollOption = {
  id: string
  label: string
  description: string | null
  url: string | null
}

export type NewPoll = {
  title: string
  note: string | null
  options: PollOption[]
}

export type Poll = NewPoll & { expiresAt: number }

export type Choice = { optionId: string; note: string | null }

/** `ranked` is ordered best first. A rank is a position in it, never a number someone sends. */
export type Ballot = { ranked: Choice[]; vetoed: Choice[] }

export type NewResponse = Ballot & { id: string; name: string | null }

/** A response as the results page sees it. Its id stays on the server, because it can edit the vote. */
export type PollResponse = Ballot & { name: string | null }

/** A random pick, and the tied options it was made from. It lapses if the tie changes. */
export type TiePick = { optionId: string; tied: string[] }

export type PollResults = Poll & {
  shareToken: string
  pick: TiePick | null
  responses: PollResponse[]
}

/** Where in the new poll form a problem is. */
export type OptionProblem = { index: number; field: 'label' | 'url' }

/** A problem worth explaining to the user. Any other error is hidden behind a generic message. */
export class PollError extends Error {
  constructor(
    message: string,
    readonly problem?: OptionProblem,
  ) {
    super(message)
  }
}

export function retentionLabel(expiresAt: number, now = Date.now()) {
  const days = Math.ceil((expiresAt - now) / DAY_MS)
  if (days <= 1) return 'Auto-deletes within a day'
  return `Auto-deletes in ${days} days`
}
