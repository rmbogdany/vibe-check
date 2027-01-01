import type { Outcome, Standing } from './scoring'

export function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`
}

/** A message for the group chat. It has no link, because the results page can delete the poll. */
export function resultMessage(
  title: string,
  winners: Standing[],
  responses: number,
  settledBy: Outcome['settledBy'] = null,
) {
  const names = winners.map((winner) => winner.option.label).join(' and ')
  const win = settledBy === 'pick' ? 'wins a random tiebreak' : 'wins'
  const verdict =
    winners.length > 1 ? `It's a tie: ${names}` : `${names} ${win}`
  return `${title}: ${verdict}! (${plural(responses, 'vote')} on Vibe Check)`
}

/** Why options level on points didn't all win, or null if there's nothing to explain. */
export function tiebreakNote({ leaders, level, settledBy }: Outcome) {
  const beaten = level.filter((standing) => !leaders.includes(standing))
  if (beaten.length === 0) return null
  const others =
    beaten.length > 2
      ? `${beaten.length} other options`
      : beaten.map((standing) => standing.option.label).join(' and ')
  switch (settledBy) {
    case 'first-places':
      return `It tied with ${others} on points, but got the most first-place votes.`
    case 'head-to-head':
      return `It tied with ${others} on points, and won the tiebreak: first-place votes, then head to head.`
    case 'pick':
      return `It tied with ${others} on points, and Vibe Check picked it at random.`
    case null:
      return `They tied with ${others} on points, but got more first-place votes.`
  }
}
