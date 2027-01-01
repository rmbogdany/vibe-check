import { renderToStaticMarkup } from 'react-dom/server'
import { plural } from '#/lib/format'
import { DAY_MS, RETENTION_DAYS, retentionLabel } from '#/lib/polls'
import appCss from '#/styles/app.css?url'

/** Lists every poll in the local database. Only the dev server loads this; see src/server.ts. */

type DebugRow = {
  title: string
  share_token: string
  results_token: string
  expires_at: number
  votes: number
}

export async function debugPage(db: D1Database) {
  const { results } = await db
    .prepare(
      `SELECT title, share_token, results_token, expires_at,
         (SELECT count(*) FROM responses WHERE poll_id = polls.id) AS votes
       FROM polls ORDER BY id DESC`,
    )
    .all<DebugRow>()
  const html = renderToStaticMarkup(<DebugDocument polls={results} />)
  return new Response(`<!doctype html>${html}`, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}

function DebugDocument({ polls }: { polls: DebugRow[] }) {
  return (
    <html lang="en" data-theme="dark">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Debug · Vibe Check</title>
        <link rel="stylesheet" href={appCss} />
      </head>
      <body>
        <main className="mx-auto max-w-3xl px-4 py-8">
          <a href="/" className="flex min-h-11 w-fit items-center text-brand">
            Back to the app
          </a>
          <h1 className="text-4xl">Debug</h1>
          <p className="mt-2 mb-8 text-muted">
            {plural(polls.length, 'poll')} in your local database.
          </p>
          <ul className="space-y-3">
            {polls.map((poll) => (
              <li
                key={poll.results_token}
                className="rounded-card border border-line bg-surface p-5"
              >
                <h2 className="text-xl break-words">{poll.title}</h2>
                <p className="mt-1 text-sm text-muted">
                  Made {madeOn(poll)} · {plural(poll.votes, 'vote')} ·{' '}
                  {retentionLabel(poll.expires_at)}
                </p>
                <p className="mt-2 flex gap-6 font-semibold text-brand">
                  <PollLink href={`/results/${poll.results_token}`}>
                    Results
                  </PollLink>
                  <PollLink href={`/p/${poll.share_token}`}>Vote</PollLink>
                </p>
              </li>
            ))}
          </ul>
        </main>
      </body>
    </html>
  )
}

function PollLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      className="flex min-h-11 items-center underline underline-offset-4"
    >
      {children}
    </a>
  )
}

function madeOn({ expires_at }: DebugRow) {
  return new Date(expires_at - RETENTION_DAYS * DAY_MS).toLocaleDateString(
    'en-US',
    { month: 'short', day: 'numeric' },
  )
}
