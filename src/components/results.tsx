import { Link, useHydrated, useRouter } from '@tanstack/react-router'
import {
  ChartNoAxesColumn,
  ChevronDown,
  Dices,
  List,
  Share2,
  Trophy,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { errorMessage } from '#/lib/error-message'
import { plural, resultMessage, tiebreakNote } from '#/lib/format'
import type { PollResponse } from '#/lib/polls'
import type { Outcome } from '#/lib/scoring'
import { useShare } from '#/lib/use-share'
import { pickWinner } from '#/server/polls.functions'
import { buttonStyle } from './button'
import { OptionLink } from './option-link'
import { Card } from './page'
import { ResultsGraph } from './results-graph'

/** Above this, each option's votes and notes start folded away. */
const SMALL_GROUP = 8

const nameOf = (response: PollResponse) => response.name ?? 'Anonymous'

/** Shrinks long names and big ties, so the result still fits on a phone. */
function winnerSize(label: string, winners: number) {
  if (winners > 3 || label.length > 80)
    return 'text-xl leading-tight sm:text-2xl'
  if (winners > 1 || label.length > 40)
    return 'text-3xl leading-none sm:text-4xl'
  return 'text-4xl leading-none sm:text-6xl'
}

export function Verdict({
  title,
  outcome,
  responses,
  resultsToken,
}: {
  title: string
  outcome: Outcome
  responses: PollResponse[]
  resultsToken: string
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const { leaders, settledBy } = outcome
  const [first] = leaders
  if (!first) return null
  const tied = leaders.length > 1
  const names = (
    <ul className={`mt-3 ${leaders.length > 3 ? 'space-y-1' : 'space-y-2'}`}>
      {leaders.map(({ option }) => (
        <li
          key={option.id}
          className={`font-display font-extrabold text-balance break-words ${winnerSize(option.label, leaders.length)}`}
        >
          {option.label}
        </li>
      ))}
    </ul>
  )

  if (first.vetoes > 0) {
    const hasNotes = responses.some(({ ranked, vetoed }) =>
      [...ranked, ...vetoed].some((choice) => choice.note),
    )
    return (
      <Card highlight>
        <h2 className="text-lg">
          Nothing survived, but {tied ? 'these came' : 'this came'} closest
        </h2>
        {names}
        <p className="mt-4 mb-5 text-muted">
          {plural(first.vetoes, 'veto', 'vetoes')} and{' '}
          {plural(first.score, 'point')}
          {tied && ' each'}. Every option was vetoed by someone, so{' '}
          {hasNotes && 'check the notes for clues, then '}
          talk it over or try fresh ideas.
        </p>
        <Link to="/" className={buttonStyle('primary')}>
          Start a new poll
        </Link>
      </Card>
    )
  }

  const note = tiebreakNote(outcome)
  return (
    <section className="animate-pop rounded-card bg-brand p-6 text-on-brand sm:p-8">
      <h2
        ref={heading}
        tabIndex={-1}
        className="flex items-center gap-2 text-lg outline-none"
      >
        <Trophy aria-hidden className="size-5" />
        {tied ? "It's a tie" : 'The vibe is'}
      </h2>
      {names}
      <p className="mt-4 mb-5 break-words">
        {plural(first.score, 'point')}
        {tied && ' each'} from {plural(responses.length, 'vote')}, and nobody
        vetoed {tied ? 'them' : 'it'}.{note && ` ${note}`}
      </p>
      <p role="status" className="sr-only">
        {settledBy === 'pick' && `Picked at random: ${first.option.label}.`}
      </p>
      {tied && (
        <PickForUs
          resultsToken={resultsToken}
          onPicked={() => heading.current?.focus()}
        />
      )}
      <ShareResult
        message={resultMessage(title, leaders, responses.length, settledBy)}
      />
    </section>
  )
}

const verdictButton =
  'inline-flex min-h-11 items-center gap-2 rounded-full bg-on-brand px-5 text-sm font-semibold text-brand focus-visible:outline-on-brand disabled:opacity-60'

/** Settles a tie at random. The server picks and saves it, so reloading can't change it. */
function PickForUs({
  resultsToken,
  onPicked,
}: {
  resultsToken: string
  onPicked: () => void
}) {
  const router = useRouter()
  const [picking, setPicking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pick = async () => {
    setPicking(true)
    setError(null)
    try {
      await pickWinner({ data: resultsToken })
      await router.invalidate()
      // This button goes away with the tie, so keep keyboard focus nearby.
      onPicked()
    } catch (cause) {
      setError(errorMessage(cause))
    }
    setPicking(false)
  }

  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={pick}
        disabled={picking}
        className={verdictButton}
      >
        <Dices aria-hidden className="size-4" />
        {picking ? 'Picking…' : 'Pick for us'}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm">
          {error}
        </p>
      )}
    </div>
  )
}

function ShareResult({ message }: { message: string }) {
  const { status, canShare, copy, share } = useShare({ text: message })
  return (
    <>
      <button
        type="button"
        onClick={canShare ? share : copy}
        className={verdictButton}
      >
        <Share2 aria-hidden className="size-4" />
        {status === 'copied' ? 'Copied for the group chat' : 'Share the result'}
      </button>
      <p role="status">
        {status === 'copied' && <span className="sr-only">Result copied.</span>}
        {status === 'blocked' && (
          <span className="mt-3 block text-sm">
            Your browser blocked copying. Here's the message: {message}
          </span>
        )}
      </p>
    </>
  )
}

const VIEWS = [
  { id: 'list', name: 'List', Icon: List },
  { id: 'graph', name: 'Graph', Icon: ChartNoAxesColumn },
] as const

type View = (typeof VIEWS)[number]['id']

function ViewSelect({
  view,
  onChange,
}: {
  view: View
  onChange: (view: View) => void
}) {
  // A tap before the page is ready would move the switch but not the view.
  const ready = useHydrated()
  return (
    <fieldset
      disabled={!ready}
      className="flex rounded-full border border-line bg-surface"
    >
      <legend className="sr-only">Results view</legend>
      {VIEWS.map(({ id, name, Icon }) => (
        <label
          key={id}
          title={name}
          className="relative flex size-11 cursor-pointer items-center justify-center"
        >
          <input
            type="radio"
            name="results-view"
            value={id}
            checked={id === view}
            onChange={() => onChange(id)}
            className="peer sr-only"
          />
          <span className="flex size-9 items-center justify-center rounded-full text-muted transition peer-checked:bg-brand peer-checked:text-on-brand peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
            <Icon aria-hidden className="size-4" />
          </span>
          <span className="sr-only">{name}</span>
        </label>
      ))}
    </fieldset>
  )
}

export function Standings({
  outcome: { standings, leaders },
  responses,
}: {
  outcome: Outcome
  responses: PollResponse[]
}) {
  const [view, setView] = useState<View>('list')
  const highest = Math.max(1, ...standings.map((s) => s.score))
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-2xl">How everyone voted</h2>
        <ViewSelect view={view} onChange={setView} />
      </div>
      {view === 'graph' ? (
        <ResultsGraph
          standings={standings}
          leaders={leaders}
          ballots={responses}
        />
      ) : (
        <>
          <p className="mt-2 text-sm text-muted">
            Higher ranks earn more points. One veto knocks an option out.
          </p>
          <ol className="mt-4 space-y-3">
            {standings.map(({ option, score, vetoes }) => (
              <li
                key={option.id}
                className="rounded-card border border-line bg-surface p-4"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <h3
                    className={`min-w-0 text-lg leading-tight ${vetoes > 0 ? 'text-muted line-through' : ''}`}
                  >
                    {option.label}
                  </h3>
                  <p className="shrink-0 text-sm font-semibold tabular-nums">
                    {vetoes > 0
                      ? `Out, ${plural(vetoes, 'veto', 'vetoes')}`
                      : plural(score, 'point')}
                  </p>
                </div>
                {vetoes === 0 && (
                  <div aria-hidden className="mt-3 h-2 rounded-full bg-line">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${(score / highest) * 100}%` }}
                    />
                  </div>
                )}
                <Votes optionId={option.id} responses={responses} />
                <OptionLink option={option} />
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}

/** Each person's rank for one option, and what they said about it. */
function Votes({
  optionId,
  responses,
}: {
  optionId: string
  responses: PollResponse[]
}) {
  const notes = responses.flatMap((response) =>
    [...response.ranked, ...response.vetoed]
      .filter((choice) => choice.optionId === optionId && choice.note)
      .map((choice) => ({
        key: response.id,
        text: choice.note,
        by: nameOf(response),
      })),
  )
  const votes = (
    <>
      <ul className="mt-3 flex flex-wrap gap-2">
        {responses.map((response) => {
          const position = response.ranked.findIndex(
            (choice) => choice.optionId === optionId,
          )
          return (
            <li
              key={response.id}
              className="flex max-w-full items-center gap-2 rounded-full border border-line bg-field px-3 py-1 text-sm"
            >
              <span className="truncate">{nameOf(response)}</span>
              {position >= 0 ? (
                <span className="font-bold tabular-nums">
                  <span className="sr-only">ranked it </span>#{position + 1}
                </span>
              ) : (
                <>
                  <X aria-hidden className="size-4 shrink-0 text-danger" />
                  <span className="sr-only">vetoed it</span>
                </>
              )}
            </li>
          )
        })}
      </ul>
      {notes.length > 0 && (
        <ul aria-label="Notes" className="mt-4 space-y-3">
          {notes.map((note) => (
            <li key={note.key} className="border-l-2 border-accent pl-3">
              <p className="break-words">“{note.text}”</p>
              <p className="text-sm break-words text-muted">{note.by}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
  if (responses.length <= SMALL_GROUP) return votes
  return (
    <details className="group">
      <summary className="mt-1 flex min-h-11 w-fit items-center gap-1 text-sm font-semibold text-muted hover:text-text [&::-webkit-details-marker]:hidden">
        {plural(responses.length, 'vote')}
        {notes.length > 0 && `, ${plural(notes.length, 'note')}`}
        <ChevronDown
          aria-hidden
          className="size-4 transition group-open:rotate-180"
        />
      </summary>
      {votes}
    </details>
  )
}
