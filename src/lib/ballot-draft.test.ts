import { expect, it } from 'vitest'
import { moveOption, newDraft, restoreOption, vetoOption } from './ballot-draft'

const draft = newDraft(['a', 'b', 'c'])

it('moves an option to a new position', () => {
  expect(moveOption(draft, 'a', 2).ranked).toEqual(['b', 'c', 'a'])
  expect(moveOption(draft, 'c', 0).ranked).toEqual(['c', 'a', 'b'])
})

it('ignores moves past either end', () => {
  expect(moveOption(draft, 'a', -1)).toBe(draft)
  expect(moveOption(draft, 'c', 3)).toBe(draft)
})

it('benches an option and restores it to the bottom', () => {
  const benched = vetoOption(draft, 'a')
  expect(benched).toMatchObject({ ranked: ['b', 'c'], vetoed: ['a'] })
  expect(restoreOption(benched, 'a')).toMatchObject({
    ranked: ['b', 'c', 'a'],
    vetoed: [],
  })
})
