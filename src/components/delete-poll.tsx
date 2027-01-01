import { Trash2 } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { errorMessage } from '#/lib/error-message'
import { deletePoll } from '#/server/polls.functions'
import { Button } from './button'
import { Alert } from './page'

export function DeletePoll({
  resultsToken,
  onDeleted,
}: {
  resultsToken: string
  onDeleted: () => void
}) {
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirm = async () => {
    setDeleting(true)
    setError(null)
    try {
      await deletePoll({ data: resultsToken })
      onDeleted()
    } catch (cause) {
      setError(errorMessage(cause))
      setDeleting(false)
    }
  }

  return (
    <>
      <Button variant="danger" onClick={() => dialog.current?.showModal()}>
        <Trash2 aria-hidden className="size-4" /> Delete poll
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-card border border-line bg-surface p-6 text-text backdrop:bg-scrim/60"
      >
        <h2 id={titleId} className="text-2xl">
          Delete this poll?
        </h2>
        <p className="mt-2 mb-5 text-muted">
          The poll and every response will be gone for good.
        </p>
        {error && <Alert>{error}</Alert>}
        <div className="mt-5 flex gap-3">
          <Button className="flex-1" onClick={() => dialog.current?.close()}>
            Keep it
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            disabled={deleting}
            onClick={confirm}
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </dialog>
    </>
  )
}
