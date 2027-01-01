import {
  Link,
  createFileRoute,
  notFound,
  useHydrated,
  useRouter,
} from '@tanstack/react-router'
import { Check, Copy, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { BookmarkHint } from '#/components/bookmark-hint'
import { Button, IconButton, buttonStyle } from '#/components/button'
import { DeletePoll } from '#/components/delete-poll'
import { Card, Page } from '#/components/page'
import { Notes, Standings, Verdict } from '#/components/results'
import { ShareLink } from '#/components/share-link'
import { plural } from '#/lib/format'
import { retentionLabel } from '#/lib/polls'
import type { PollResults } from '#/lib/polls'
import { pickWinners, rankOptions } from '#/lib/scoring'
import { useShare } from '#/lib/use-share'
import { getResults } from '#/server/polls.functions'

export const Route = createFileRoute('/results/$resultsToken')({
  loader: async ({ params }) => {
    const results = await getResults({ data: params.resultsToken })
    if (!results) throw notFound()
    return results
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `Results: ${loaderData?.title ?? 'Vibe Check'}` },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: ResultsPage,
})

function ResultsPage() {
  const [deleted, setDeleted] = useState(false)
  return deleted ? (
    <DeletedPage />
  ) : (
    <PollPage onDeleted={() => setDeleted(true)} />
  )
}

function DeletedPage() {
  // The button that had focus is gone, so tell screen readers what happened.
  useEffect(() => {
    document.title = 'Poll deleted · Vibe Check'
    document.querySelector('h1')?.focus()
  }, [])
  return (
    <Page
      title="Poll deleted."
      intro="The poll and every vote are gone. If you bookmarked this page, you can remove it."
    >
      <Link to="/" className={buttonStyle('primary')}>
        Make another poll
      </Link>
    </Page>
  )
}

function PollPage({ onDeleted }: { onDeleted: () => void }) {
  const { resultsToken } = Route.useParams()
  const poll = Route.useLoaderData()
  const manage = (
    <ManagePoll poll={poll} resultsToken={resultsToken} onDeleted={onDeleted} />
  )
  useRefreshOnReturn()

  if (poll.responses.length === 0) {
    return (
      <Page title="Your poll is ready." intro="Now send it to the group.">
        <div className="space-y-6">
          <SharePoll poll={poll} heading={poll.title} />
          <SaveResults />
          {manage}
        </div>
      </Page>
    )
  }

  const standings = rankOptions(poll.options, poll.responses)
  return (
    <Page
      wide
      title={poll.title}
      intro={<ResponseCount count={poll.responses.length} />}
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-10">
        <div className="lg:col-span-2">
          <Verdict
            title={poll.title}
            winners={pickWinners(standings)}
            responses={poll.responses.length}
          />
        </div>
        <Standings standings={standings} responses={poll.responses} />
        <div className="space-y-8">
          <Notes {...poll} />
          <SharePoll poll={poll} heading="Still waiting on someone?" />
          {manage}
        </div>
      </div>
    </Page>
  )
}

/** Nothing else leads back here, so ask people to keep the address before they leave. */
function SaveResults() {
  const url = useHydrated() ? window.location.href : ''
  const { status, copy } = useShare({ url })
  return (
    <Card>
      <h2 className="text-2xl">Save this page</h2>
      <p className="mt-2 text-muted">
        Votes show up here, and it's the only way back to them. Keep the address
        to yourself.
      </p>
      <BookmarkHint className="mt-4" />
      <Button className="mt-4" onClick={copy}>
        {status === 'copied' ? (
          <Check aria-hidden className="size-4" />
        ) : (
          <Copy aria-hidden className="size-4" />
        )}
        {status === 'copied' ? 'Copied' : 'Copy address'}
      </Button>
      <p role="status" className="text-sm text-muted">
        {status === 'copied' && (
          <span className="sr-only">Address copied.</span>
        )}
        {status === 'blocked' &&
          "Your browser blocked copying. Copy this page's address from the address bar instead."}
      </p>
    </Card>
  )
}

function SharePoll({ poll, heading }: { poll: PollResults; heading: string }) {
  return (
    <Card highlight={poll.responses.length === 0}>
      <h2 className="mb-4 text-2xl">{heading}</h2>
      <ShareLink path={`/p/${poll.shareToken}`} title={poll.title} />
      <Link
        to="/p/$shareToken"
        params={{ shareToken: poll.shareToken }}
        target="_blank"
        className="mt-2 -mb-2 flex min-h-11 w-fit items-center text-sm font-semibold text-brand underline-offset-4 hover:underline"
      >
        Add your own vote
        <span className="sr-only"> (opens in a new tab)</span>
      </Link>
    </Card>
  )
}

function ManagePoll({
  poll,
  resultsToken,
  onDeleted,
}: {
  poll: PollResults
  resultsToken: string
  onDeleted: () => void
}) {
  return (
    <section className="text-sm text-muted">
      <h2 className="mb-1 text-lg text-text">Done with this poll?</h2>
      <p className="mb-4">
        Keep this page's address to yourself: anyone who has it can see the
        results and delete the poll. {retentionLabel(poll.expiresAt)}.
      </p>
      <DeletePoll resultsToken={resultsToken} onDeleted={onDeleted} />
    </section>
  )
}

function ResponseCount({ count }: { count: number }) {
  const router = useRouter()
  const [refreshing, setRefreshing] = useState(false)

  const refresh = async () => {
    setRefreshing(true)
    await router.invalidate()
    setRefreshing(false)
  }

  return (
    <div className="flex flex-wrap items-center gap-x-2">
      <p role="status">{plural(count, 'vote')} so far</p>
      <IconButton label="Refresh votes" onClick={refresh} disabled={refreshing}>
        <RefreshCw
          aria-hidden
          className={`size-4 ${refreshing ? 'animate-spin' : ''}`}
        />
      </IconButton>
      <BookmarkHint className="basis-full text-sm" />
    </div>
  )
}

/** Loads new votes when someone comes back from the group chat. */
function useRefreshOnReturn() {
  const router = useRouter()
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') void router.invalidate()
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [router])
}
