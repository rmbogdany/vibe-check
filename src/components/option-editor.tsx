import { ChevronDown, X } from 'lucide-react'
import { useId } from 'react'
import type { KeyboardEvent } from 'react'
import { LIMITS } from '#/lib/polls'
import type { OptionProblem } from '#/lib/polls'
import { IconButton } from './button'
import { TextField } from './text-field'

export type OptionFields = {
  key: number
  label: string
  description: string
  url: string
  /** Whether the description and link are showing. */
  open: boolean
}

export function OptionEditor({
  option,
  number,
  required,
  autoFocus,
  invalid,
  errorId,
  onChange,
  onEnter,
  onRemove,
}: {
  option: OptionFields
  number: number
  required: boolean
  autoFocus: boolean
  /** The field to mark as needing a fix, which `errorId` explains. */
  invalid?: OptionProblem['field']
  errorId: string
  onChange: (changes: Partial<OptionFields>) => void
  onEnter: () => void
  onRemove?: () => void
}) {
  const detailsId = useId()
  const { open } = option
  const problemProps = (field: OptionProblem['field']) =>
    invalid === field
      ? { 'aria-invalid': true, 'aria-describedby': errorId }
      : {}

  const onKeyDown = (event: KeyboardEvent) => {
    // While composing Japanese or Chinese text, Enter confirms the word.
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    event.preventDefault()
    onEnter()
  }

  return (
    <>
      <div className="flex items-center gap-1">
        <span
          aria-hidden
          className="w-6 shrink-0 font-display text-lg font-extrabold text-muted tabular-nums"
        >
          {number}
        </span>
        <TextField
          label={`Option ${number}`}
          hideLabel
          optional={!required}
          required={required}
          autoFocus={autoFocus}
          enterKeyHint="next"
          data-option={option.key}
          {...problemProps('label')}
          className="min-w-0 flex-1"
          value={option.label}
          maxLength={LIMITS.label}
          placeholder={required ? 'Option' : 'Optional'}
          onKeyDown={onKeyDown}
          onChange={(event) => onChange({ label: event.target.value })}
        />
        <IconButton
          label={`Details for option ${number}`}
          aria-expanded={open}
          aria-controls={detailsId}
          onClick={() => onChange({ open: !open })}
        >
          <ChevronDown
            aria-hidden
            className={`size-5 transition ${open ? 'rotate-180' : ''}`}
          />
        </IconButton>
        {onRemove && (
          <IconButton label={`Remove option ${number}`} onClick={onRemove}>
            <X aria-hidden className="size-5" />
          </IconButton>
        )}
      </div>
      <div
        id={detailsId}
        hidden={!open}
        className="mt-3 mb-2 ml-7 space-y-3 border-l-2 border-line pl-4"
      >
        <TextField
          label="Description"
          optional
          value={option.description}
          maxLength={LIMITS.description}
          onChange={(event) => onChange({ description: event.target.value })}
        />
        <TextField
          label="Link"
          optional
          inputMode="url"
          data-link={option.key}
          {...problemProps('url')}
          autoCapitalize="none"
          placeholder="Menu, tickets, listing…"
          value={option.url}
          maxLength={LIMITS.url}
          onChange={(event) => onChange({ url: event.target.value })}
        />
      </div>
    </>
  )
}
