import { Trophy } from 'lucide-react'

const EXAMPLE = [
  { label: 'Tacos on 5th', detail: '9 points', width: '100%' },
  { label: 'Backyard pizza', detail: '6 points', width: '66%' },
  { label: 'Karaoke', detail: 'Out, 1 veto', width: null },
]

/** Shows newcomers what they'll get before they make anything. */
export function ExampleResult() {
  return (
    <figure className="self-start rounded-card border border-line bg-surface p-5">
      <figcaption className="mb-4 flex items-center gap-2 text-sm font-semibold text-muted">
        <Trophy aria-hidden className="size-4 text-brand" /> What you'll get:
        dinner, decided
      </figcaption>
      <ul className="space-y-4">
        {EXAMPLE.map(({ label, detail, width }) => (
          <li key={label}>
            <div className="flex items-baseline justify-between gap-4">
              <span
                className={`font-display font-bold ${width ? '' : 'text-muted line-through'}`}
              >
                {label}
              </span>
              <span className="text-sm text-muted">{detail}</span>
            </div>
            {width && (
              <div aria-hidden className="mt-2 h-2 rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width }}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </figure>
  )
}
