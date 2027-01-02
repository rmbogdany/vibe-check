import { describe, expect, it } from 'vitest'
import { LIMITS } from './polls'
import {
  assertCompleteBallot,
  parseNewPoll,
  parseSubmission,
} from './validation'

const poll = {
  title: ' Friday dinner ',
  note: '',
  options: [{ label: 'Ramen', url: 'example.com/menu' }, { label: 'Tacos' }],
}

const withUrl = (url: string) => ({
  ...poll,
  options: [{ label: 'Ramen', url }, { label: 'Tacos' }],
})

describe('parseNewPoll', () => {
  it('trims text, assigns ids and completes links', () => {
    expect(parseNewPoll(poll)).toEqual({
      title: 'Friday dinner',
      note: null,
      options: [
        {
          id: 'option-1',
          label: 'Ramen',
          description: null,
          url: 'https://example.com/menu',
        },
        { id: 'option-2', label: 'Tacos', description: null, url: null },
      ],
    })
  })

  it.each([
    'javascript:alert(1)',
    'data:text/html,hi',
    'not a link',
    'https://',
    'https://google.com@example.com',
  ])('rejects %s as a link', (url) => {
    expect(() => parseNewPoll(withUrl(url))).toThrow('web link')
  })

  it('skips blank rows, but still numbers errors by row', () => {
    const blank = { label: ' ', description: '', url: '' }
    const [ramen, tacos] = poll.options
    const labels = (options: unknown[]) =>
      parseNewPoll({ ...poll, options }).options.map((option) => option.label)
    expect(labels([ramen, blank, tacos, blank])).toEqual(['Ramen', 'Tacos'])
    expect(() =>
      labels([ramen, tacos, blank, { ...blank, description: 'Cheap' }]),
    ).toThrow("Option 4 can't be empty.")
  })

  it('points to the option and field that need fixing', () => {
    const problemWith = (option: object) => {
      try {
        parseNewPoll({ ...poll, options: [...poll.options, option] })
      } catch (error) {
        return error
      }
    }
    expect(problemWith({ label: 'Pho', url: 'nope' })).toMatchObject({
      message: 'Option 3: "nope" doesn\'t look like a web link.',
      problem: { index: 2, field: 'url' },
    })
    expect(problemWith({ label: '', url: 'pho.com' })).toMatchObject({
      problem: { index: 2, field: 'label' },
    })
  })

  it.each([
    ['no input', undefined],
    ['a blank title', { ...poll, title: '  ' }],
    ['a long title', { ...poll, title: 'x'.repeat(LIMITS.title + 1) }],
    ['one option', { ...poll, options: [{ label: 'Ramen' }] }],
    ['too many options', { ...poll, options: Array(16).fill({ label: 'x' }) }],
    [
      'one option and a blank',
      { ...poll, options: [{ label: 'x' }, { label: '' }] },
    ],
    ['the wrong types', { ...poll, title: { $ne: null } }],
  ])('rejects %s', (_case, input) => {
    expect(() => parseNewPoll(input)).toThrow()
  })
})

describe('parseSubmission', () => {
  const submission = {
    shareToken: 'A'.repeat(22),
    response: {
      id: '3f0f7a3e-5a57-4c6e-9d0a-1f2b3c4d5e6f',
      name: ' Ana ',
      ranked: [{ optionId: 'option-1', rank: -1000 }],
      vetoed: [],
    },
  }

  it('drops fields it does not know, such as a forged rank', () => {
    expect(parseSubmission(submission).response).toEqual({
      id: submission.response.id,
      name: 'Ana',
      ranked: [{ optionId: 'option-1', note: null }],
      vetoed: [],
    })
  })

  it.each([
    ['a malformed token', { ...submission, shareToken: "' OR 1=1 --" }],
    [
      'a malformed id',
      { ...submission, response: { ...submission.response, id: '1' } },
    ],
    [
      'an all-veto ballot',
      { ...submission, response: { ...submission.response, ranked: [] } },
    ],
  ])('rejects %s', (_case, input) => {
    expect(() => parseSubmission(input)).toThrow()
  })
})

describe('assertCompleteBallot', () => {
  const { options } = parseNewPoll(poll)
  const choices = (...ids: string[]) =>
    ids.map((optionId) => ({ optionId, note: null }))

  it('accepts a ballot placing every option once', () => {
    expect(() =>
      assertCompleteBallot(options, {
        ranked: choices('option-2'),
        vetoed: choices('option-1'),
      }),
    ).not.toThrow()
  })

  it.each([
    ['a missing option', ['option-1'], []],
    ['a repeated option', ['option-1', 'option-1'], []],
    [
      'an option both ranked and vetoed',
      ['option-1', 'option-2'],
      ['option-1'],
    ],
    ["another poll's option", ['option-1', 'option-9'], []],
  ])('rejects %s', (_case, ranked, vetoed) => {
    expect(() =>
      assertCompleteBallot(options, {
        ranked: choices(...ranked),
        vetoed: choices(...vetoed),
      }),
    ).toThrow('exactly once')
  })
})
