import { describe, expect, it } from 'vitest'
import type { Ballot, PollOption, TiePick } from './polls'
import {
  decide,
  pickLeaders,
  rankOptions,
  votesByPlace,
  votesFor,
} from './scoring'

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
  it('gives first place N points, down to 1 for last', () => {
    expect(scores(ballot('abc'))).toEqual({ a: 3, b: 2, c: 1 })
  })

  it('gives a place the same points when something was vetoed', () => {
    expect(scores(ballot('ab', 'c'))).toEqual({ a: 3, b: 2, c: 0 })
  })

  it('adds points across ballots', () => {
    expect(scores(ballot('abc'), ballot('bac'))).toEqual({ a: 5, b: 5, c: 2 })
  })

  it('sorts a vetoed option last, whatever its score', () => {
    const standings = rankOptions(options, [
      ballot('abc'),
      ballot('abc'),
      ballot('bc', 'a'),
    ])
    expect(standings.at(-1)).toMatchObject({
      option: { id: 'a' },
      score: 6,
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
    ).toEqual(['a', 'c'])
  })

  it('uses points when vetoes are level, and keeps real ties', () => {
    expect(
      leaders(ballot('ab', 'c'), ballot('ac', 'b'), ballot('bc', 'a')),
    ).toEqual(['a'])
    expect(leaders(ballot('a', 'bc'), ballot('bc', 'a'))).toEqual(['a', 'b'])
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
    expect(scores(...ballots)).toEqual({ a: 8, b: 8, c: 8 })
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
    expect(scores(...ballots)).toEqual({ a: 11, b: 11, c: 8 })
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

describe('votesFor', () => {
  it('lists each vote best first, leaving vetoes out', () => {
    const ballots = [ballot('ba', 'c'), ballot('abc'), ballot('cab')]
    expect(votesFor('a', ballots)).toEqual([
      { place: 1, points: 3 },
      { place: 2, points: 2 },
      { place: 2, points: 2 },
    ])
    expect(votesFor('c', ballots)).toHaveLength(2)
  })

  it('adds up to the score', () => {
    const ballots = [ballot('abc'), ballot('cba'), ballot('ba', 'c')]
    for (const { option, score } of rankOptions(options, ballots)) {
      const points = votesFor(option.id, ballots).map((vote) => vote.points)
      expect(points.reduce((a, b) => a + b, 0)).toBe(score)
    }
  })
})

describe('votesByPlace', () => {
  it('totals votes and points, folding low places into the last group', () => {
    const votes = votesFor('a', [ballot('abc'), ballot('bac'), ballot('bca')])
    expect(votesByPlace(votes, 3)).toEqual([
      { votes: 1, points: 3 },
      { votes: 1, points: 2 },
      { votes: 1, points: 1 },
    ])
    expect(votesByPlace(votes, 2)).toEqual([
      { votes: 1, points: 3 },
      { votes: 2, points: 3 },
    ])
  })
})
