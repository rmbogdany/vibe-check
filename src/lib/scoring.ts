import type { Ballot, PollOption } from './polls'

export type Standing = {
  option: PollOption
  score: number
  vetoes: number
}

/**
 * Borda count: on a ballot ranking N options, first place earns N−1 points and
 * last place earns 0. Vetoes earn nothing, and options with vetoes sort last.
 */
export function rankOptions(
  options: PollOption[],
  ballots: Ballot[],
): Standing[] {
  return options
    .map((option) => {
      let score = 0
      let vetoes = 0
      for (const { ranked, vetoed } of ballots) {
        const position = ranked.findIndex((c) => c.optionId === option.id)
        if (position >= 0) score += ranked.length - 1 - position
        if (vetoed.some((c) => c.optionId === option.id)) vetoes += 1
      }
      return { option, score, vetoes }
    })
    .sort((a, b) => a.vetoes - b.vetoes || b.score - a.score)
}

/** The top-scoring options nobody vetoed: several if tied, none if all were vetoed. */
export function pickWinners(standings: Standing[]): Standing[] {
  const alive = standings.filter((standing) => standing.vetoes === 0)
  return alive.filter((standing) => standing.score === alive[0]?.score)
}
