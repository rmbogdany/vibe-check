import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronDown, ChevronUp, GripVertical, X } from 'lucide-react'
import { useId, useState } from 'react'
import { LIMITS } from '#/lib/polls'
import type { PollOption } from '#/lib/polls'
import { IconButton } from './button'
import { OptionLink } from './option-link'
import { TextField } from './text-field'

export function RankedOption({
  option,
  index,
  total,
  note,
  onNoteChange,
  onMove,
  onVeto,
}: {
  option: PollOption
  index: number
  total: number
  note: string
  onNoteChange: (note: string) => void
  onMove: (to: number) => void
  onVeto: () => void
}) {
  const detailsId = useId()
  const [open, setOpen] = useState(false)
  const sortable = useSortable({ id: option.id })
  const isFirst = index === 0
  const isLast = index === total - 1

  return (
    <li
      ref={sortable.setNodeRef}
      style={{
        transform: CSS.Translate.toString(sortable.transform),
        transition: sortable.transition,
      }}
      className={`relative rounded-card border bg-surface ${
        isFirst ? 'border-brand' : 'border-line'
      } ${sortable.isDragging ? 'z-10 shadow-2xl' : ''}`}
    >
      {/* On very small phones the buttons get their own row, so names stay readable. */}
      <div className="flex items-center gap-1 p-1.5 max-[375px]:flex-wrap">
        <button
          type="button"
          aria-label={`${index + 1}. Drag ${option.label}`}
          className={`flex min-h-14 w-13 shrink-0 cursor-grab touch-none items-center justify-center rounded-field active:cursor-grabbing ${
            isFirst ? 'text-brand' : 'text-muted'
          }`}
          {...sortable.attributes}
          {...sortable.listeners}
        >
          <GripVertical aria-hidden className="size-4 shrink-0" />
          <span
            aria-hidden
            className="min-w-7 text-center font-display text-3xl font-extrabold tabular-nums"
          >
            {index + 1}
          </span>
        </button>

        <h3 className="min-w-0 flex-1 font-sans tracking-normal">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={detailsId}
            onClick={() => setOpen(!open)}
            className="block min-h-14 w-full rounded-field px-1 text-left"
          >
            <span className="block font-display leading-tight font-bold text-wrap">
              {option.label}
            </span>
            <span className="mt-0.5 block truncate text-sm font-normal text-muted">
              {note || option.description || 'Add a note'}
            </span>
          </button>
        </h3>

        {/* aria-disabled, not disabled, so focus survives reaching either end. */}
        <div className="flex shrink-0 max-[375px]:w-full max-[375px]:justify-end">
          <IconButton
            label={`Move ${option.label} up`}
            aria-disabled={isFirst}
            onClick={() => onMove(index - 1)}
          >
            <ChevronUp aria-hidden className="size-5" />
          </IconButton>
          <IconButton
            label={`Move ${option.label} down`}
            aria-disabled={isLast}
            onClick={() => onMove(index + 1)}
          >
            <ChevronDown aria-hidden className="size-5" />
          </IconButton>
          <IconButton
            label={`Bench ${option.label}`}
            data-focus={`bench-${option.id}`}
            onClick={onVeto}
            className="text-danger"
          >
            <X aria-hidden className="size-5" />
          </IconButton>
        </div>
      </div>

      <div id={detailsId} hidden={!open} className="space-y-3 px-4 pt-1 pb-4">
        {option.description && (
          <p className="text-sm break-words text-muted">{option.description}</p>
        )}
        <OptionLink option={option} />
        <TextField
          label="Your note"
          optional
          value={note}
          maxLength={LIMITS.choiceNote}
          placeholder="Only if we go early…"
          onChange={(event) => onNoteChange(event.target.value)}
        />
      </div>
    </li>
  )
}
