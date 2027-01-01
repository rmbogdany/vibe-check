import { expect, it } from 'vitest'
import { plural, resultMessage, tiebreakNote } from './format'

const winner = (label: string) => ({
  option: { id: label, label, description: null, url: null },
  score: 3,
  vetoes: 0,
})

it('pluralizes', () => {
  expect(plural(1, 'vote')).toBe('1 vote')
  expect(plural(2, 'veto', 'vetoes')).toBe('2 vetoes')
})

it('announces a winner or a tie', () => {
  expect(resultMessage('Friday', [winner('Ramen')], 1)).toBe(
    'Friday: Ramen wins! (1 vote on Vibe Check)',
  )
  expect(resultMessage('Friday', [winner('Ramen'), winner('Tacos')], 4)).toBe(
    "Friday: It's a tie: Ramen and Tacos! (4 votes on Vibe Check)",
  )
})

it('says when a winner was picked at random', () => {
  expect(resultMessage('Friday', [winner('Ramen')], 4, 'pick')).toBe(
    'Friday: Ramen wins a random tiebreak! (4 votes on Vibe Check)',
  )
})

it('explains a tiebreak only when one left something out', () => {
  const [ramen, tacos] = [winner('Ramen'), winner('Tacos')]
  const level = [ramen, tacos]
  expect(
    tiebreakNote({ standings: level, level, leaders: level, settledBy: null }),
  ).toBeNull()
  expect(
    tiebreakNote({
      standings: level,
      level,
      leaders: [ramen],
      settledBy: 'pick',
    }),
  ).toBe('It tied with Tacos on points, and Vibe Check picked it at random.')
})
