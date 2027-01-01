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

/**
 * The options in first place, several if tied. They win if nobody vetoed them;
 * if every option was vetoed, they're the closest call: fewest vetoes, then points.
 */
export function pickLeaders(standings: Standing[]): Standing[] {
  const [first] = standings
  return standings.filter(
    ({ vetoes, score }) => vetoes === first?.vetoes && score === first.score,
  )
}
