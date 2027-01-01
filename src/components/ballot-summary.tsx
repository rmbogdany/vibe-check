import type { BallotDraft } from '#/lib/ballot-draft'
import type { PollOption } from '#/lib/polls'
import { Card } from './page'

/** What someone just sent, as a receipt. */
export function BallotSummary({
  options,
  draft,
}: {
  options: PollOption[]
  draft: BallotDraft
}) {
  const label = (id: string) => options.find((o) => o.id === id)?.label
  return (
    <Card>
      <h2 className="mb-3 text-xl">What you sent</h2>
      <ol className="space-y-2">
        {draft.ranked.map((id, index) => (
          <li key={id} className="flex items-baseline gap-3">
            <span
              aria-hidden
              className={`min-w-6 font-display text-xl font-extrabold tabular-nums ${index === 0 ? 'text-brand' : 'text-muted'}`}
            >
              {index + 1}
            </span>
            <span className="min-w-0 break-words">{label(id)}</span>
          </li>
        ))}
      </ol>
      {draft.vetoed.length > 0 && (
        <p className="mt-4 border-t border-line pt-4 text-sm break-words text-muted">
          Benched: {draft.vetoed.map(label).join(', ')}
        </p>
      )}
    </Card>
  )
}
