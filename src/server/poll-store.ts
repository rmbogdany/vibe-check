import { DAY_MS, LIMITS, PollError, RETENTION_DAYS } from '#/lib/polls'
import type {
  Ballot,
  NewPoll,
  NewResponse,
  Poll,
  PollOption,
  PollResults,
} from '#/lib/polls'
import { assertCompleteBallot } from '#/lib/validation'

/** Every database query. Values are always bound, never put into the SQL text. */

type PollRow = {
  id: number
  share_token: string
  title: string
  note: string | null
  options: string
  expires_at: number
}

type ResponseRow = {
  id: string
  name: string | null
  ballot: string
  submitted_at: number
}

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
  if (!row) return null
  const { results } = await db
    .prepare('SELECT * FROM responses WHERE poll_id = ? ORDER BY submitted_at')
    .bind(row.id)
    .all<ResponseRow>()
  return {
    ...toPoll(row),
    shareToken: row.share_token,
    responses: results.map((response) => ({
      ...(JSON.parse(response.ballot) as Ballot),
      id: response.id,
      name: response.name,
      submittedAt: response.submitted_at,
    })),
  }
}

export async function addResponse(
  db: D1Database,
  shareToken: string,
  { id, name, ranked, vetoed }: NewResponse,
  now = Date.now(),
) {
  const poll = await findRow(db, 'share_token', shareToken, now)
  if (!poll) throw new PollError('This poll no longer exists.')
  assertCompleteBallot(toPoll(poll).options, { ranked, vetoed })

  // Leaves out this response, so retrying a saved one works even on a full poll.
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
       VALUES (?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`,
    )
    .bind(id, poll.id, name, JSON.stringify({ ranked, vetoed }), now)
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
