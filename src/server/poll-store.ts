import { DAY_MS, LIMITS, PollError, RETENTION_DAYS } from '#/lib/polls'
import type {
  Ballot,
  NewPoll,
  NewResponse,
  Poll,
  PollOption,
  PollResults,
  TiePick,
} from '#/lib/polls'
import { decide } from '#/lib/scoring'
import { assertCompleteBallot } from '#/lib/validation'

/** Every database query. Values are always bound, never put into the SQL text. */

type PollRow = {
  id: number
  share_token: string
  title: string
  note: string | null
  options: string
  expires_at: number
  pick: string | null
}

type ResponseRow = { name: string | null; ballot: string }

/** 128 random bits as 22 URL-safe characters. */
function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}

function toPoll(row: PollRow): Poll {
  return {
    title: row.title,
    note: row.note,
    options: JSON.parse(row.options) as PollOption[],
    expiresAt: row.expires_at,
  }
}

function toPick(row: PollRow) {
  return row.pick ? (JSON.parse(row.pick) as TiePick) : null
}

function findRow(
  db: D1Database,
  column: 'share_token' | 'results_token',
  token: string,
  now: number,
) {
  return db
    .prepare(`SELECT * FROM polls WHERE ${column} = ? AND expires_at > ?`)
    .bind(token, now)
    .first<PollRow>()
}

export async function createPoll(
  db: D1Database,
  poll: NewPoll,
  now = Date.now(),
) {
  const shareToken = newToken()
  const resultsToken = newToken()
  const expiresAt = now + RETENTION_DAYS * DAY_MS
  await db
    .prepare(
      `INSERT INTO polls (share_token, results_token, title, note, options, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      shareToken,
      resultsToken,
      poll.title,
      poll.note,
      JSON.stringify(poll.options),
      expiresAt,
    )
    .run()
  return { shareToken, resultsToken }
}

/** What a respondent may see. It must never include the results token. */
export async function findPoll(
  db: D1Database,
  shareToken: string,
  now = Date.now(),
): Promise<Poll | null> {
  const row = await findRow(db, 'share_token', shareToken, now)
  return row && toPoll(row)
}

export async function findResults(
  db: D1Database,
  resultsToken: string,
  now = Date.now(),
): Promise<PollResults | null> {
  const row = await findRow(db, 'results_token', resultsToken, now)
  return row && loadResults(db, row)
}

async function loadResults(db: D1Database, row: PollRow): Promise<PollResults> {
  const { results } = await db
    .prepare(
      'SELECT name, ballot FROM responses WHERE poll_id = ? ORDER BY submitted_at',
    )
    .bind(row.id)
    .all<ResponseRow>()
  return {
    ...toPoll(row),
    shareToken: row.share_token,
    pick: toPick(row),
    responses: results.map((response) => ({
      ...(JSON.parse(response.ballot) as Ballot),
      name: response.name,
    })),
  }
}

/** Saves a response, or replaces it if its sender edited it. Returns false if the poll is gone. */
export async function addResponse(
  db: D1Database,
  shareToken: string,
  { id, name, ranked, vetoed }: NewResponse,
  now = Date.now(),
) {
  const poll = await findRow(db, 'share_token', shareToken, now)
  if (!poll) return false
  assertCompleteBallot(toPoll(poll).options, { ranked, vetoed })

  // Leaves out this response, so resending a saved one works even on a full poll.
  const count = await db
    .prepare(
      'SELECT count(*) AS total FROM responses WHERE poll_id = ? AND id <> ?',
    )
    .bind(poll.id, id)
    .first<number>('total')
  if ((count ?? 0) >= LIMITS.responses) {
    throw new PollError("This poll is full and can't take more responses.")
  }

  await db
    .prepare(
      `INSERT INTO responses (id, poll_id, name, ballot, submitted_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET name = excluded.name, ballot = excluded.ballot
       WHERE poll_id = excluded.poll_id`,
    )
    .bind(id, poll.id, name, JSON.stringify({ ranked, vetoed }), now)
    .run()
  return true
}

/** Picks a winner at random, unless the tie is already settled. */
export async function pickWinner(
  db: D1Database,
  resultsToken: string,
  now = Date.now(),
) {
  const row = await findRow(db, 'results_token', resultsToken, now)
  if (!row) throw new PollError('This poll no longer exists.')
  const { options, responses, pick } = await loadResults(db, row)
  if (responses.length === 0) return
  const { leaders } = decide(options, responses, pick)
  if (leaders.length < 2 || leaders.some((s) => s.vetoes > 0)) return

  const tied = leaders.map((s) => s.option.id)
  const [random = 0] = crypto.getRandomValues(new Uint32Array(1))
  const optionId = tied[random % tied.length]
  if (!optionId) return
  const next: TiePick = { optionId, tied }
  // Only replaces the pick read above, so two clicks at once can't both win.
  await db
    .prepare('UPDATE polls SET pick = ? WHERE id = ? AND pick IS ?')
    .bind(JSON.stringify(next), row.id, row.pick)
    .run()
}

export async function deletePoll(db: D1Database, resultsToken: string) {
  await db
    .prepare('DELETE FROM polls WHERE results_token = ?')
    .bind(resultsToken)
    .run()
}

export async function deleteExpiredPolls(db: D1Database, now = Date.now()) {
  await db.prepare('DELETE FROM polls WHERE expires_at <= ?').bind(now).run()
}
