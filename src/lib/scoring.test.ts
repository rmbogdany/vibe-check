import { describe, expect, it } from 'vitest'
import type { Ballot, PollOption } from './polls'
import { pickLeaders, rankOptions } from './scoring'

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
