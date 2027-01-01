import { expect, it } from 'vitest'
import { plural, resultMessage } from './format'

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
