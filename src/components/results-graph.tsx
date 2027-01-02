import { Trophy } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { plural } from '#/lib/format'
import type { Ballot } from '#/lib/polls'
import { votesFor } from '#/lib/scoring'
import type { Standing } from '#/lib/scoring'

const COLORS = ['bg-brand', 'bg-brand/45', 'bg-line']

/** Above this, blocks would get too thin to tell apart, so each color becomes one slice. */
const MAX_BLOCKS = 12

/** A bar of points for each option still in the running, split by the places that earned them. */
export function ResultsGraph({
  standings,
  leaders,
  ballots,
}: {
  standings: Standing[]
  leaders: Standing[]
  ballots: Ballot[]
}) {
  const vetoed = standings.filter((s) => s.vetoes > 0)
  // If everything was vetoed, chart it all rather than show an empty graph.
  const allVetoed = vetoed.length === standings.length
  const charted = allVetoed ? standings : standings.filter((s) => !s.vetoes)
  const highest = Math.max(1, ...charted.map((s) => s.score))
  const showVotes = ballots.length <= MAX_BLOCKS
  const key = [
    '1st',
    '2nd',
    standings.length > 3 ? '3rd or lower' : '3rd',
  ].slice(0, standings.length)

  return (
    <>
      <p className="mt-2 text-sm text-muted">
        {showVotes ? 'Each block is a vote.' : 'Longer bars have more points.'}{' '}
        1st place is worth {standings.length} points, and last place is worth 1.
      </p>
      <div className="mt-4 rounded-card border border-line bg-surface p-4">
        <ul aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {key.map((name, index) => (
            <li key={name} className="flex items-center gap-2">
              <span
                className={`size-4 rounded-sm forced-color-adjust-none ${COLORS[index]}`}
              />
              {name}
            </li>
          ))}
        </ul>
        <ol className="mt-5 space-y-4">
          {charted.map((standing) => {
            const { option, score, vetoes } = standing
            const won = !allVetoed && leaders.includes(standing)
            const votes = votesFor(option.id, ballots)
            const slices = key
              .map((name, index) => {
                const inPlace = votes.filter(
                  ({ place }) => Math.min(place, 3) === index + 1,
                )
                return {
                  name,
                  color: COLORS[index] ?? '',
                  votes: inPlace.length,
                  points: inPlace.reduce(
                    (total, vote) => total + vote.points,
                    0,
                  ),
                }
              })
              .filter((slice) => slice.votes > 0)
            const width = (score / highest) * 100
            return (
              <li key={option.id}>
                <div
                  className={`flex items-baseline justify-between gap-4 ${won ? 'font-bold' : ''}`}
                >
                  <h3 className="min-w-0 font-sans text-base leading-tight font-[inherit] tracking-normal">
                    {won && (
                      <>
                        <Trophy
                          aria-hidden
                          className="mr-1.5 inline size-4 align-[-0.125em] text-brand"
                        />
                        <span className="sr-only">
                          {leaders.length > 1 ? 'Tied for first: ' : 'Winner: '}
                        </span>
                      </>
                    )}
                    {option.label}
                  </h3>
                  <p className="shrink-0 text-sm tabular-nums">
                    {plural(score, 'point')}
                    {vetoes > 0 && `, ${plural(vetoes, 'veto', 'vetoes')}`}
                  </p>
                </div>
                <ExplainedBar
                  width={width}
                  slices={slices}
                  parts={
                    showVotes
                      ? votes.map(({ place, points }) => ({
                          name: ordinal(place),
                          color: COLORS[Math.min(place, 3) - 1] ?? '',
                          votes: 1,
                          points,
                        }))
                      : slices
                  }
                />
              </li>
            )
          })}
        </ol>
        {vetoed.length > 0 && (
          <p className="mt-4 border-t border-line pt-3 text-sm break-words text-muted">
            {allVetoed
              ? 'Every option was vetoed. Fewest vetoes come first.'
              : `Vetoed: ${vetoed.map((s) => s.option.label).join(', ')}`}
          </p>
        )}
      </div>
    </>
  )
}

type Slice = { name: string; color: string; votes: number; points: number }

/** 1st, 2nd, 3rd, 4th. Enough for a poll's 15 options: it would get 21st wrong. */
const ordinal = (place: number) =>
  `${place}${['st', 'nd', 'rd'][place - 1] ?? 'th'}`

const describe = (slices: Slice[]) =>
  slices
    .map(
      ({ name, votes, points }) =>
        `${name}: ${plural(votes, 'vote')}, ${plural(points, 'point')}`,
    )
    .join('. ')

function Bar({
  width,
  parts,
  active,
}: {
  /** A percentage of the row. */
  width: number
  parts: Slice[]
  /** Outlines this part. Dimming the rest would make 1st look like 2nd. */
  active?: number
}) {
  return (
    <span aria-hidden className="flex h-7" style={{ width: `${width}%` }}>
      {parts.map(({ points, color }, index) => (
        <span
          key={index}
          data-part
          className="min-w-0 basis-0"
          style={{ flexGrow: points }}
        >
          {/* The gap shrinks with the block, so thin ones never vanish. */}
          <span
            className={`block h-full w-[max(100%-2px,75%)] rounded-xs forced-color-adjust-none ${color} ${active === index ? 'relative outline-2 outline-text' : ''}`}
          />
        </span>
      ))}
    </span>
  )
}

/** How close to the middle of a thin section a tap has to land. */
const TAP_REACH = 12

/** The section of a bar at `x`, or null past its end. Taps lean toward thin ones. */
function sectionAt(bar: HTMLElement, x: number, tapped: boolean) {
  const parts = [...bar.querySelectorAll('[data-part]')].map((part, index) => {
    const { left, right } = part.getBoundingClientRect()
    return { index, left, right, distance: Math.abs(x - (left + right) / 2) }
  })
  const [thin] = parts
    .filter(
      ({ left, right, distance }) =>
        tapped && right - left < TAP_REACH * 2 && distance <= TAP_REACH,
    )
    .sort((a, b) => a.distance - b.distance)
  const hit = thin ?? parts.find(({ left, right }) => x >= left && x < right)
  return hit?.index ?? null
}

/**
 * A bar that explains the section someone points at or taps. Keyboard focus, or
 * a tap past the end of the bar, explains every section at once.
 */
function ExplainedBar({
  width,
  parts,
  slices,
}: {
  width: number
  /** What's drawn: a block for each vote, or the slices themselves. */
  parts: Slice[]
  /** The votes grouped by color, to explain the whole bar. */
  slices: Slice[]
}) {
  const button = useRef<HTMLButtonElement>(null)
  const touching = useRef(false)
  const [open, setOpen] = useState<number | 'all' | null>(null)

  // Safari doesn't focus a tapped button, so blur alone can't close this.
  useEffect(() => {
    if (open === null) return
    const closeOutside = (event: PointerEvent) => {
      if (!button.current?.contains(event.target as Node)) setOpen(null)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(null)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  const active = typeof open === 'number' ? open : undefined
  const shown =
    open === 'all' ? slices : parts.filter((_, index) => open === index)
  const total = parts.reduce((sum, { points }) => sum + points, 0)
  const before = parts
    .slice(0, active ?? 0)
    .reduce((sum, { points }) => sum + points, 0)
  const middle =
    active === undefined
      ? 0
      : ((before + (parts[active]?.points ?? 0) / 2) / total) * width

  return (
    <button
      ref={button}
      type="button"
      aria-label={describe(slices)}
      onPointerDown={(event) => {
        touching.current = event.pointerType === 'touch'
      }}
      onPointerMove={(event) => {
        if (event.pointerType === 'touch') return
        setOpen(sectionAt(event.currentTarget, event.clientX, false))
      }}
      onPointerLeave={(event) => event.pointerType !== 'touch' && setOpen(null)}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) setOpen('all')
      }}
      onBlur={() => setOpen(null)}
      onClick={(event) => {
        // A keyboard press has no position.
        if (event.detail === 0) setOpen('all')
        else if (touching.current) {
          setOpen(sectionAt(event.currentTarget, event.clientX, true) ?? 'all')
        }
      }}
      // Taller than the bar, to be easy to tap without spreading the rows out.
      className="relative -mt-0.5 -mb-2 flex h-11 w-full items-center rounded-sm"
    >
      <span className="w-full">
        <Bar width={width} parts={parts} active={active} />
      </span>
      {shown.length > 0 && (
        <span
          aria-hidden
          // Lines up with its section, and can't stick out of the row.
          style={{ left: `${middle}%`, transform: `translateX(-${middle}%)` }}
          className="pointer-events-none absolute top-full z-10 grid w-max max-w-full gap-1 rounded-field border border-control bg-field px-3 py-2 text-left text-sm tabular-nums"
        >
          {shown.map(({ name, color, votes, points }) => (
            <span key={name} className="flex items-center gap-2">
              <span
                className={`size-3 shrink-0 rounded-sm forced-color-adjust-none ${color}`}
              />
              <span>
                <b>{name}:</b> {plural(votes, 'vote')},{' '}
                {plural(points, 'point')}
              </span>
            </span>
          ))}
        </span>
      )}
    </button>
  )
}
