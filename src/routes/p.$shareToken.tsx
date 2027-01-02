import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useState } from 'react'
import { BallotSummary } from '#/components/ballot-summary'
import { BigButton, Button, buttonStyle } from '#/components/button'
import { PollGonePage } from '#/components/message-page'
import { Alert, Page } from '#/components/page'
import { RankingBoard } from '#/components/ranking-board'
import { TextField } from '#/components/text-field'
import { errorMessage } from '#/lib/error-message'
import { focusHeading } from '#/lib/focus-heading'
import { LIMITS } from '#/lib/polls'
import { useBallot } from '#/lib/use-ballot'
import { getPoll, submitResponse } from '#/server/polls.functions'

export const Route = createFileRoute('/p/$shareToken')({
  loader: async ({ params }) => {
    const poll = await getPoll({ data: params.shareToken })
    if (!poll) throw notFound()
    return poll
  },
  // Names the poll in the preview that chat apps show for the link.
  head: ({ loaderData }) => {
    const title = `${loaderData?.title ?? 'Poll unavailable'} · Vibe Check`
    const description = "Rank the options and veto your hard no's."
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { name: 'robots', content: 'noindex' },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
      ],
    }
  },
  component: RespondPage,
})

function RespondPage() {
  const { shareToken } = Route.useParams()
  const poll = Route.useLoaderData()
  const { ballot, update, reset } = useBallot(
    shareToken,
    poll.options.map((option) => option.id),
  )
  const [sending, setSending] = useState(false)
  const [gone, setGone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { id, draft, name, sent } = ballot

  const send = async () => {
    setSending(true)
    setError(null)
    const toChoice = (optionId: string) => ({
      optionId,
      note: draft.notes[optionId] ?? null,
    })
    try {
      const { saved } = await submitResponse({
        data: {
          shareToken,
          response: {
            id,
            name,
            ranked: draft.ranked.map(toChoice),
            vetoed: draft.vetoed.map(toChoice),
          },
        },
      })
      if (saved) update({ sent: true })
      else setGone(true)
      window.scrollTo(0, 0)
      focusHeading()
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setSending(false)
    }
  }

  if (gone) return <PollGonePage />

  if (sent) {
    return (
      <Page
        title="Vibes received."
        intro={
          <p role="status">
            Your ranking for “{poll.title}” is in. Whoever made the poll can see
            the results. Changed your mind? You can still edit it.
          </p>
        }
      >
        <BallotSummary options={poll.options} draft={draft} />
        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            variant="primary"
            onClick={() => {
              update({ sent: false })
              focusHeading()
            }}
          >
            Edit my vote
          </Button>
          <Button
            onClick={() => {
              reset()
              focusHeading()
            }}
          >
            Someone else's turn on this phone
          </Button>
          <Link to="/" className={buttonStyle('secondary')}>
            Make your own poll
          </Link>
        </div>
      </Page>
    )
  }

  return (
    <Page title={poll.title} intro={poll.note}>
      <RankingBoard
        options={poll.options}
        draft={draft}
        onChange={(next) => update({ draft: next })}
      />
      <TextField
        label="Your name"
        optional
        autoComplete="given-name"
        className="mt-8"
        value={name}
        maxLength={LIMITS.name}
        onChange={(event) => update({ name: event.target.value })}
      />
      {/* Pinned, so sending is in thumb's reach, unless zoom or a sideways phone leaves too little room. */}
      <div className="bottom-0 z-20 [@media(min-height:30rem)]:sticky -mx-4 mt-6 space-y-3 bg-linear-to-t from-canvas from-70% to-transparent px-4 pt-8 pb-5">
        {error && <Alert>{error}</Alert>}
        {draft.ranked.length === 0 ? (
          <p role="status" className="py-4 text-center font-semibold">
            Rough crowd. Leave at least one alive.
          </p>
        ) : (
          <BigButton busy={sending} onClick={send}>
            {sending ? 'Sending…' : 'Send my vibes'}
          </BigButton>
        )}
      </div>
    </Page>
  )
}
