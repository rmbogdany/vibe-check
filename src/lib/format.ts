import type { Standing } from './scoring'

export function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`
}

/** A message for the group chat. It has no link, because the results page can delete the poll. */
export function resultMessage(
  title: string,
  winners: Standing[],
  responses: number,
) {
  const names = winners.map((winner) => winner.option.label).join(' and ')
  const verdict = winners.length > 1 ? `It's a tie: ${names}` : `${names} wins`
  return `${title}: ${verdict}! (${plural(responses, 'vote')} on Vibe Check)`
}
