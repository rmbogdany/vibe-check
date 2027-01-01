import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { BigButton } from '#/components/button'
import { ExampleResult } from '#/components/example-result'
import { OptionEditor } from '#/components/option-editor'
import type { OptionFields } from '#/components/option-editor'
import { Alert, Card, PageHeader } from '#/components/page'
import { TextField } from '#/components/text-field'
import { errorMessage } from '#/lib/error-message'
import { LIMITS, RETENTION_DAYS } from '#/lib/polls'
import { parseNewPoll } from '#/lib/validation'
import { createPoll } from '#/server/polls.functions'

export const Route = createFileRoute('/')({ component: CreatePollPage })

function CreatePollPage() {
  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 content-start gap-8 px-4 pt-6 pb-16 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-14">
      <PageHeader
        title="Get the plan out of the group chat."
        intro="Share a link. Everyone ranks the options and vetoes the hard no's. You get a winner."
      />
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <CreatePollForm />
      </div>
      <ExampleResult />
    </main>
  )
}

const blankOption = (key: number): OptionFields => ({
  key,
  label: '',
  description: '',
  url: '',
})

function CreatePollForm() {
  const navigate = useNavigate()
  const nextKey = useRef(3)
  const form = useRef<HTMLFormElement>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [options, setOptions] = useState([0, 1, 2].map(blankOption))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isFull = options.length === LIMITS.maxOptions

  const updateOption = (key: number, changes: Partial<OptionFields>) =>
    setOptions((all) =>
      all.map((option) =>
        option.key === key ? { ...option, ...changes } : option,
      ),
    )

  const addOption = () => {
    if (!isFull) setOptions([...options, blankOption(nextKey.current++)])
  }

  const removeOption = (key: number) => {
    setOptions(options.filter((option) => option.key !== key))
    // The pressed button is about to disappear, so keep keyboard users in place.
    requestAnimationFrame(() => addButton.current?.focus())
  }

  /** Enter moves down the list, and adds a row at the end. */
  const goToNextOption = (index: number) => {
    const next = options[index + 1]
    if (!next) return addOption()
    form.current
      ?.querySelector<HTMLInputElement>(`[data-option="${next.key}"]`)
      ?.focus()
  }

  const submit = async (event: SubmitEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const poll = parseNewPoll({ title, note, options })
      const { resultsToken } = await createPoll({ data: poll })
      await navigate({ to: '/results/$resultsToken', params: { resultsToken } })
    } catch (cause) {
      setError(errorMessage(cause))
      setSubmitting(false)
    }
  }

  return (
    <form ref={form} onSubmit={submit} className="space-y-5">
      <Card className="space-y-5">
        <TextField
          label="What are we deciding?"
          required
          value={title}
          maxLength={LIMITS.title}
          placeholder="Where are we eating Friday?"
          onChange={(event) => setTitle(event.target.value)}
        />
        <TextField
          label="A note for the group"
          optional
          value={note}
          maxLength={LIMITS.pollNote}
          placeholder="Keep it cheap, I'm broke"
          onChange={(event) => setNote(event.target.value)}
        />
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Options</legend>
          <ul className="space-y-2">
            {options.map((option, index) => (
              <li key={option.key}>
                <OptionEditor
                  option={option}
                  number={index + 1}
                  required={index < LIMITS.minOptions}
                  autoFocus={option.key > 2}
                  onChange={(changes) => updateOption(option.key, changes)}
                  onEnter={() => goToNextOption(index)}
                  onRemove={
                    options.length > LIMITS.minOptions
                      ? () => removeOption(option.key)
                      : undefined
                  }
                />
              </li>
            ))}
          </ul>
          {!isFull && (
            <button
              ref={addButton}
              type="button"
              onClick={addOption}
              className="mt-2 flex min-h-11 items-center gap-2 rounded-full pr-4 text-sm font-semibold text-brand underline-offset-4 hover:underline"
            >
              <Plus aria-hidden className="size-5" /> Add option
            </button>
          )}
          <p role="status" className="text-sm text-muted">
            {isFull && (
              <span className="mt-3 block">
                That's the most a poll can have: {LIMITS.maxOptions} options.
              </span>
            )}
          </p>
        </fieldset>
      </Card>

      {error && <Alert>{error}</Alert>}
      <BigButton type="submit" disabled={submitting}>
        {submitting ? 'Creating…' : 'Create poll'}
      </BigButton>
      <p className="text-center text-sm text-muted">
        No accounts. Polls delete themselves after {RETENTION_DAYS} days.
      </p>
    </form>
  )
}
