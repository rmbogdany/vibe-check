import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { Announcements, DragEndEvent, Modifier } from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { Undo2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { moveOption, restoreOption, vetoOption } from '#/lib/ballot-draft'
import type { BallotDraft } from '#/lib/ballot-draft'
import { LIMITS } from '#/lib/polls'
import type { PollOption } from '#/lib/polls'
import { RankedOption } from './ranked-option'
import { TextField } from './text-field'

const verticalOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 })

export function RankingBoard({
  options,
  draft,
  onChange,
}: {
  options: PollOption[]
  draft: BallotDraft
  onChange: (draft: BallotDraft) => void
}) {
  const board = useRef<HTMLDivElement>(null)
  const [announcement, setAnnouncement] = useState('')
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const byId = new Map(options.map((option) => [option.id, option]))
  const label = (id: string | number) => byId.get(String(id))?.label ?? ''
  const place = (id: string | number) =>
    `${draft.ranked.indexOf(String(id)) + 1} of ${draft.ranked.length}`

  const move = (id: string, to: number) => {
    const next = moveOption(draft, id, to)
    if (next === draft) return
    onChange(next)
    setAnnouncement(`${label(id)} is now ${to + 1} of ${next.ranked.length}.`)
  }

  const setNote = (id: string, note: string) =>
    onChange({ ...draft, notes: { ...draft.notes, [id]: note } })

  const veto = (id: string) => {
    onChange(vetoOption(draft, id))
    setAnnouncement(`${label(id)} benched.`)
    // The pressed button is about to disappear, so keep keyboard users in place.
    const index = draft.ranked.indexOf(id)
    const neighbour = draft.ranked[index + 1] ?? draft.ranked[index - 1]
    focusButton(neighbour ? `bench-${neighbour}` : `restore-${id}`)
  }

  const restore = (id: string) => {
    onChange(restoreOption(draft, id))
    setAnnouncement(`${label(id)} is back, in last place.`)
    focusButton(`bench-${id}`)
  }

  const focusButton = (name: string) =>
    requestAnimationFrame(() =>
      board.current
        ?.querySelector<HTMLElement>(`[data-focus="${name}"]`)
        ?.focus(),
    )

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over) move(String(active.id), draft.ranked.indexOf(String(over.id)))
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${label(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${label(active.id)} is over position ${place(over.id)}.` : '',
    onDragEnd: ({ active }) => `Dropped ${label(active.id)}.`,
    onDragCancel: ({ active }) => `${label(active.id)} went back.`,
  }

  return (
    <div ref={board}>
      <p role="status" className="sr-only">
        {announcement}
      </p>

      <h2 className="text-xl">Your ranking</h2>
      <p className="mt-1 mb-4 text-sm text-muted">
        Put your favourite on top: drag the numbers or tap the arrows. Tap ✕ to
        bench a hard no, or a name to see details and add a note.
      </p>
      <DndContext
        id="ranking"
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[verticalOnly]}
        accessibility={{ announcements }}
        onDragEnd={onDragEnd}
      >
        <SortableContext
          items={draft.ranked}
          strategy={verticalListSortingStrategy}
        >
          <ol className="space-y-2">
            {draft.ranked.map((id, index) => (
              <RankedOption
                key={id}
                option={byId.get(id)!}
                index={index}
                total={draft.ranked.length}
                note={draft.notes[id] ?? ''}
                onNoteChange={(note) => setNote(id, note)}
                onMove={(to) => move(id, to)}
                onVeto={() => veto(id)}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      <section className="mt-6 rounded-card border border-dashed border-control p-5">
        <h2 className="text-xl">Benched</h2>
        {draft.vetoed.length === 0 ? (
          <p className="mt-1 text-sm text-muted">
            Nothing yet. One veto from anyone knocks an option out.
          </p>
        ) : (
          <ul className="mt-3 space-y-5">
            {draft.vetoed.map((id) => (
              <li key={id} className="max-w-full animate-bench">
                <button
                  type="button"
                  data-focus={`restore-${id}`}
                  onClick={() => restore(id)}
                  className="flex min-h-11 max-w-full items-center gap-2 rounded-3xl border border-control px-4 py-2 text-left text-sm text-muted transition hover:text-text"
                >
                  <span className="sr-only">Put back </span>
                  <span className="min-w-0 break-words line-through">
                    {label(id)}
                  </span>
                  <Undo2 aria-hidden className="size-4 shrink-0" />
                </button>
                <TextField
                  label="Why not?"
                  aria-label={`Why not? Your note on ${label(id)} (optional)`}
                  optional
                  className="mt-2"
                  value={draft.notes[id] ?? ''}
                  maxLength={LIMITS.choiceNote}
                  onChange={(event) => setNote(id, event.target.value)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
