import { describe, expect, it } from 'vitest'
import { newDraft } from './ballot-draft'
import { isSavedBallot } from './use-ballot'

const optionIds = ['option-1', 'option-2']
const saved = { id: 'x', draft: newDraft(optionIds), name: '', sent: false }

describe('isSavedBallot', () => {
  it('accepts a ballot that matches the poll', () => {
    expect(isSavedBallot(saved, optionIds)).toBe(true)
  })

  it.each([
    ['nothing stored', null],
    ['null notes', { ...saved, draft: { ...saved.draft, notes: null } }],
    ['missing options', { ...saved, draft: newDraft(['option-1']) }],
  ])('rejects %s', (_case, value) => {
    expect(isSavedBallot(value, optionIds)).toBe(false)
  })
})
