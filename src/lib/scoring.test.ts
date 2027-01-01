import { describe, expect, it } from 'vitest'
import type { Ballot, PollOption, TiePick } from './polls'
import { decide, pickLeaders, rankOptions } from './scoring'

const options: PollOption[] = ['a', 'b', 'c'].map((id) => ({
  id,
  label: id.toUpperCase(),
  description: null,
  url: null,
}))

/** `ballot('ab', 'c')` ranks A over B and vetoes C. */
function ballot(ranked: string, vetoed = ''): Ballot {
  const choices = (ids: string) =>
    [...ids].map((optionId) => ({ optionId, note: null }))
  return { ranked: choices(ranked), vetoed: choices(vetoed) }
}

function scores(...ballots: Ballot[]) {
  const standings = rankOptions(options, ballots)
  return Object.fromEntries(standings.map((s) => [s.option.id, s.score]))
}

function leaders(...ballots: Ballot[]) {
  return pickLeaders(rankOptions(options, ballots)).map((s) => s.option.id)
}

describe('rankOptions', () => {
  it('gives first place N−1 points, down to 0 for last', () => {
    expect(scores(ballot('abc'))).toEqual({ a: 2, b: 1, c: 0 })
  })

  it('counts only the options that person ranked', () => {
    expect(scores(ballot('ab', 'c'))).toEqual({ a: 1, b: 0, c: 0 })
  })

  it('adds points across ballots', () => {
    expect(scores(ballot('abc'), ballot('bac'))).toEqual({ a: 3, b: 3, c: 0 })
  })

  it('sorts a vetoed option last, whatever its score', () => {
    const standings = rankOptions(options, [
      ballot('abc'),
      ballot('abc'),
      ballot('bc', 'a'),
    ])
    expect(standings.at(-1)).toMatchObject({
      option: { id: 'a' },
      score: 4,
      vetoes: 1,
    })
  })
})

describe('pickLeaders', () => {
  it('picks the highest score', () => {
    expect(leaders(ballot('bac'))).toEqual(['b'])
  })

  it('lets a single veto knock out the favourite', () => {
    expect(leaders(ballot('abc'), ballot('abc'), ballot('bc', 'a'))).toEqual([
      'b',
    ])
  })

  it('returns every option in a tie', () => {
    expect(leaders(ballot('abc'), ballot('bac'))).toEqual(['a', 'b'])
  })

  it('picks the fewest vetoes when every option was vetoed', () => {
    expect(
      leaders(ballot('a', 'bc'), ballot('ca', 'b'), ballot('bc', 'a')),
    ).toEqual(['c'])
  })

  it('uses points when vetoes are level, and keeps real ties', () => {
    expect(
      leaders(ballot('ab', 'c'), ballot('ac', 'b'), ballot('bc', 'a')),
    ).toEqual(['a'])
    expect(leaders(ballot('a', 'bc'), ballot('bc', 'a'))).toEqual(['b'])
    expect(leaders(ballot('a', 'bc'), ballot('b', 'ac'))).toEqual(['a', 'b'])
  })
})

describe('decide', () => {
  const settle = (ballots: Ballot[], pick: TiePick | null = null) => {
    const { leaders: left, settledBy } = decide(options, ballots, pick)
    return [left.map((s) => s.option.id).join(''), settledBy]
  }
  const even = [ballot('abc'), ballot('bac')]

  it('leaves a clear winner alone', () => {
    expect(settle([ballot('bac')])).toEqual(['b', null])
  })

  it('breaks a tie by first-place votes, and lists the winner first', () => {
    const ballots = [ballot('bca'), ballot('bac'), ballot('acb'), ballot('cab')]
    expect(scores(...ballots)).toEqual({ a: 4, b: 4, c: 4 })
    expect(settle(ballots)).toEqual(['b', 'first-places'])
    expect(decide(options, ballots, null).standings[0]?.option.id).toBe('b')
  })

  it('then breaks it head to head', () => {
    // A and B each have two first places, but three of five people prefer A.
    const ballots = [
      ballot('abc'),
      ballot('abc'),
      ballot('bac'),
      ballot('bca'),
      ballot('cab'),
    ]
    expect(scores(...ballots)).toEqual({ a: 6, b: 6, c: 3 })
    expect(settle(ballots)).toEqual(['a', 'head-to-head'])
  })

  it('leaves a dead heat tied until there is a pick', () => {
    expect(settle(even)).toEqual(['ab', null])
    expect(settle(even, { optionId: 'b', tied: ['b', 'a'] })).toEqual([
      'b',
      'pick',
    ])
  })

  it('drops the pick when the tie changes or gets settled', () => {
    expect(settle(even, { optionId: 'b', tied: ['a', 'b', 'c'] })).toEqual([
      'ab',
      null,
    ])
    expect(
      settle([...even, ballot('abc')], { optionId: 'b', tied: ['a', 'b'] }),
    ).toEqual(['a', null])
  })

  it("doesn't choose between options that were all vetoed", () => {
    const ballots = [ballot('a', 'bc'), ballot('b', 'ac')]
    expect(settle(ballots, { optionId: 'a', tied: ['a', 'b'] })).toEqual([
      'ab',
      null,
    ])
  })
})
