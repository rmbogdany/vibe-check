import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import type { SQLInputValue } from 'node:sqlite'
import { beforeEach, describe, expect, it } from 'vitest'
import { DAY_MS, LIMITS, RETENTION_DAYS } from '#/lib/polls'
import type { NewPoll, NewResponse } from '#/lib/polls'
import {
  addResponse,
  createPoll,
  deleteExpiredPolls,
  deletePoll,
  findPoll,
  findResults,
  pickWinner,
} from './poll-store'

/** Runs the real migrations and queries on in-memory SQLite, through the parts of D1 we use. */
function createTestDatabase() {
  const sqlite = new DatabaseSync(':memory:')
  for (const file of readdirSync('migrations').sort()) {
    sqlite.exec(readFileSync(`migrations/${file}`, 'utf8'))
  }
  const prepare = (sql: string) => {
    const statement = sqlite.prepare(sql)
    let values: SQLInputValue[] = []
    const bound = {
      bind(...next: SQLInputValue[]) {
        values = next
        return bound
      },
      async first(column?: string) {
        const row = statement.get(...values)
        return (column ? row?.[column] : row) ?? null
      },
      async all() {
        return { results: statement.all(...values) }
      },
      async run() {
        statement.run(...values)
      },
    }
    return bound
  }
  return { sqlite, db: { prepare } as unknown as D1Database }
}

const poll: NewPoll = {
  title: "Friday'; DROP TABLE polls; --",
  note: null,
  options: ['option-1', 'option-2'].map((id) => ({
    id,
    label: id,
    description: null,
    url: null,
  })),
}

const response = (overrides: Partial<NewResponse> = {}): NewResponse => ({
  id: crypto.randomUUID(),
  name: 'Ana',
  ranked: [{ optionId: 'option-2', note: 'yes!' }],
  vetoed: [{ optionId: 'option-1', note: null }],
  ...overrides,
})

const NOW = 1_800_000_000_000
const EXPIRED = NOW + RETENTION_DAYS * DAY_MS

let sqlite: DatabaseSync
let db: D1Database
let tokens: { shareToken: string; resultsToken: string }

beforeEach(async () => {
  ;({ sqlite, db } = createTestDatabase())
  tokens = await createPoll(db, poll, NOW)
})

const storedResponses = () =>
  sqlite.prepare('SELECT count(*) AS total FROM responses').get()?.total

describe('access by token', () => {
  it('issues two different URL-safe tokens', () => {
    expect(tokens.shareToken).toMatch(/^[\w-]{22}$/)
    expect(tokens.resultsToken).toMatch(/^[\w-]{22}$/)
    expect(tokens.shareToken).not.toBe(tokens.resultsToken)
  })

  it('never shows a respondent the results token or responses', async () => {
    const found = await findPoll(db, tokens.shareToken, NOW)
    expect(found).toEqual({ ...poll, expiresAt: EXPIRED })
  })

  it("doesn't accept one kind of token as the other", async () => {
    expect(await findPoll(db, tokens.resultsToken, NOW)).toBeNull()
    expect(await findResults(db, tokens.shareToken, NOW)).toBeNull()
  })
})

describe('responses', () => {
  it('stores a ballot and returns it with the results', async () => {
    const sent = response()
    await addResponse(db, tokens.shareToken, sent, NOW)
    const results = await findResults(db, tokens.resultsToken, NOW)
    const { id: _secret, ...visible } = sent
    expect(results?.responses).toEqual([visible])
  })

  it('counts a retried send once', async () => {
    const sent = response()
    await addResponse(db, tokens.shareToken, sent, NOW)
    await addResponse(db, tokens.shareToken, sent, NOW)
    expect(storedResponses()).toBe(1)
  })

  it('replaces an edited vote, keeping its place in the list', async () => {
    const sent = response()
    await addResponse(db, tokens.shareToken, sent, NOW)
    await addResponse(db, tokens.shareToken, response({ name: 'Bo' }), NOW + 1)
    const edited = {
      ...sent,
      name: 'Ana B',
      ranked: [{ optionId: 'option-1', note: null }],
      vetoed: [{ optionId: 'option-2', note: 'closed' }],
    }
    await addResponse(db, tokens.shareToken, edited, NOW + 2)
    const results = await findResults(db, tokens.resultsToken, NOW)
    expect(results?.responses.map((r) => r.name)).toEqual(['Ana B', 'Bo'])
    expect(results?.responses[0]?.vetoed).toEqual(edited.vetoed)
  })

  it("can't edit a vote through another poll", async () => {
    const sent = response()
    await addResponse(db, tokens.shareToken, sent, NOW)
    const other = await createPoll(db, poll, NOW)
    await addResponse(db, other.shareToken, { ...sent, name: 'Mallory' }, NOW)
    const results = await findResults(db, tokens.resultsToken, NOW)
    expect(results?.responses.map((r) => r.name)).toEqual(['Ana'])
  })

  it('rejects an incomplete ballot', async () => {
    const incomplete = response({ vetoed: [] })
    await expect(
      addResponse(db, tokens.shareToken, incomplete, NOW),
    ).rejects.toThrow('exactly once')
    expect(storedResponses()).toBe(0)
  })

  it('stops accepting responses at the limit', async () => {
    for (let i = 0; i < LIMITS.responses; i++) {
      await addResponse(db, tokens.shareToken, response(), NOW)
    }
    await expect(
      addResponse(db, tokens.shareToken, response(), NOW),
    ).rejects.toThrow('full')
  })

  it('accepts a retry of the response that filled the poll', async () => {
    const last = response()
    for (let i = 1; i < LIMITS.responses; i++) {
      await addResponse(db, tokens.shareToken, response(), NOW)
    }
    await addResponse(db, tokens.shareToken, last, NOW)
    await addResponse(db, tokens.shareToken, last, NOW)
    expect(storedResponses()).toBe(LIMITS.responses)
  })
})

describe('picking a winner', () => {
  const prefer = (...ids: string[]) =>
    response({
      ranked: ids.map((optionId) => ({ optionId, note: null })),
      vetoed: [],
    })
  const savedPick = async () =>
    (await findResults(db, tokens.resultsToken, NOW))?.pick

  beforeEach(async () => {
    await addResponse(
      db,
      tokens.shareToken,
      prefer('option-1', 'option-2'),
      NOW,
    )
  })

  it('picks one of the tied options and keeps it', async () => {
    await addResponse(
      db,
      tokens.shareToken,
      prefer('option-2', 'option-1'),
      NOW,
    )
    await pickWinner(db, tokens.resultsToken, NOW)
    const pick = await savedPick()
    expect(pick?.tied).toEqual(['option-1', 'option-2'])
    expect(pick?.tied).toContain(pick?.optionId)

    for (let i = 0; i < 20; i++) await pickWinner(db, tokens.resultsToken, NOW)
    expect(await savedPick()).toEqual(pick)
  })

  it('does nothing when there is a clear winner', async () => {
    await pickWinner(db, tokens.resultsToken, NOW)
    expect(await savedPick()).toBeNull()
  })

  it('needs the results token', async () => {
    await expect(pickWinner(db, tokens.shareToken, NOW)).rejects.toThrow(
      'no longer exists',
    )
  })
})

describe('deletion', () => {
  beforeEach(() => addResponse(db, tokens.shareToken, response(), NOW))

  it('deletes a poll and its responses with the results token only', async () => {
    await deletePoll(db, tokens.shareToken)
    expect(await findPoll(db, tokens.shareToken, NOW)).not.toBeNull()

    await deletePoll(db, tokens.resultsToken)
    expect(await findPoll(db, tokens.shareToken, NOW)).toBeNull()
    expect(storedResponses()).toBe(0)
  })

  it('hides an expired poll, then purges it', async () => {
    expect(await findPoll(db, tokens.shareToken, EXPIRED)).toBeNull()
    expect(await addResponse(db, tokens.shareToken, response(), EXPIRED)).toBe(
      false,
    )

    await deleteExpiredPolls(db, EXPIRED - 1)
    expect(storedResponses()).toBe(1)
    await deleteExpiredPolls(db, EXPIRED)
    expect(storedResponses()).toBe(0)
  })
})
