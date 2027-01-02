import { Link, useRouter } from '@tanstack/react-router'
import { errorMessage } from '#/lib/error-message'
import { RETENTION_DAYS } from '#/lib/polls'
import { Button, buttonStyle } from './button'
import { Page } from './page'

export function NotFoundPage() {
  return (
    <Page
      title="This link doesn't lead anywhere"
      intro={`Check it for typos. Polls also disappear ${RETENTION_DAYS} days after they're made, or sooner if their creator deletes them.`}
    >
      <Link to="/" className={buttonStyle('primary')}>
        Make a poll
      </Link>
    </Page>
  )
}

/** For a poll that disappeared while someone was filling it in. */
export function PollGonePage() {
  return (
    <Page
      title="This poll is gone."
      intro="It expired or its creator deleted it before your vote arrived, so there's nothing left to send."
    >
      <Link to="/" className={buttonStyle('primary')}>
        Make a poll
      </Link>
    </Page>
  )
}

export function ErrorPage({ error }: { error: unknown }) {
  const router = useRouter()
  return (
    <Page title="This page didn't load" intro={errorMessage(error)}>
      <Button variant="primary" onClick={() => router.invalidate()}>
        Try again
      </Button>
    </Page>
  )
}
