import type { Ballot, PollOption, TiePick } from './polls'

export type Standing = {
  option: PollOption
  score: number
  vetoes: number
}

/**
 * In a poll of N options, 1st place earns N points, 2nd earns N−1, and so on.
 * A place is worth the same on every ballot, whatever else that person vetoed.
 */
function pointsAt(position: number, { ranked, vetoed }: Ballot) {
  return ranked.length + vetoed.length - position
}

/** Adds up each option's points. Vetoes earn nothing, and options with vetoes sort last. */
export function rankOptions(
  options: PollOption[],
  ballots: Ballot[],
): Standing[] {
  return options
    .map((option) => {
      let score = 0
      let vetoes = 0
      for (const ballot of ballots) {
        const { ranked, vetoed } = ballot
        const position = ranked.findIndex((c) => c.optionId === option.id)
        if (position >= 0) score += pointsAt(position, ballot)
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

export type Outcome = {
  /** Every option, with the leaders first. */
  standings: Standing[]
  /** One winner, or several if nothing has settled the tie. */
  leaders: Standing[]
  /** Everyone who was level on points before any tiebreak, leaders included. */
  level: Standing[]
  settledBy: 'first-places' | 'head-to-head' | 'pick' | null
}

/**
 * Settles a tie for first by first-place votes, then head to head, then by a
 * saved random pick. If every option was vetoed there's no winner to settle.
 */
export function decide(
  options: PollOption[],
  ballots: Ballot[],
  pick: TiePick | null,
): Outcome {
  const standings = rankOptions(options, ballots)
  const level = pickLeaders(standings)
  const outcome = (
    leaders: Standing[],
    settledBy: Outcome['settledBy'],
  ): Outcome => ({
    standings: [...leaders, ...standings.filter((s) => !leaders.includes(s))],
    leaders,
    level,
    settledBy,
  })
  if (level.length < 2 || level.some((s) => s.vetoes > 0)) {
    return outcome(level, null)
  }

  const remaining = mostFirstPlaces(level, ballots)
  if (remaining.length === 1) return outcome(remaining, 'first-places')

  const champion = remaining.find((s) =>
    remaining.every((rival) => s === rival || beats(s, rival, ballots)),
  )
  if (champion) return outcome([champion], 'head-to-head')

  const picked = remaining.find((s) => s.option.id === pick?.optionId)
  const sameTie =
    pick?.tied.length === remaining.length &&
    remaining.every((s) => pick.tied.includes(s.option.id))
  return picked && sameTie
    ? outcome([picked], 'pick')
    : outcome(remaining, null)
}

function mostFirstPlaces(tied: Standing[], ballots: Ballot[]) {
  const firsts = tied.map(
    ({ option }) =>
      ballots.filter(({ ranked }) => ranked[0]?.optionId === option.id).length,
  )
  const most = Math.max(...firsts)
  return tied.filter((_, index) => firsts[index] === most)
}

/** Whether more people ranked `a` above `b` than the other way round. Nobody vetoed either. */
function beats(a: Standing, b: Standing, ballots: Ballot[]) {
  let lead = 0
  for (const { ranked } of ballots) {
    const place = (s: Standing) =>
      ranked.findIndex((choice) => choice.optionId === s.option.id)
    lead += Math.sign(place(b) - place(a))
  }
  return lead > 0
}

/** Each vote that ranked an option, best first: its place, from 1, and the points it earned. */
export function votesFor(optionId: string, ballots: Ballot[]) {
  return ballots
    .flatMap((ballot) => {
      const position = ballot.ranked.findIndex((c) => c.optionId === optionId)
      if (position < 0) return []
      return [{ place: position + 1, points: pointsAt(position, ballot) }]
    })
    .sort((a, b) => a.place - b.place)
}

/**
 * Adds up an option's votes by place: 1st, 2nd and so on, with every place from
 * `groups` down counted together in the last group.
 */
export function votesByPlace(
  votes: ReturnType<typeof votesFor>,
  groups: number,
) {
  const totals = Array.from({ length: groups }, () => ({ votes: 0, points: 0 }))
  for (const { place, points } of votes) {
    const group = totals[Math.min(place, groups) - 1]
    if (!group) continue
    group.votes += 1
    group.points += points
  }
  return totals
}
