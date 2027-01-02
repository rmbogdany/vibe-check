import { LIMITS, PollError } from './polls'
import type {
  Choice,
  NewPoll,
  NewResponse,
  OptionProblem,
  PollOption,
} from './polls'

/** Turns untrusted input into typed data, or throws a PollError that says what to fix. */

const TOKEN = /^[A-Za-z0-9_-]{22}$/
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

const invalidRequest = () => new PollError('That request was not valid.')

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw invalidRequest()
  }
  return value as Record<string, unknown>
}

function list(value: unknown, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) {
    throw invalidRequest()
  }
  return value
}

function optionalText(
  value: unknown,
  name: string,
  max: number,
): string | null {
  if (value === null || value === undefined) return null
  if (typeof value !== 'string') throw invalidRequest()
  const text = value.trim()
  if (text.length > max) {
    throw new PollError(`${name} can be at most ${max} characters.`)
  }
  return text || null
}

function requiredText(
  value: unknown,
  name: string,
  max: number,
  problem?: OptionProblem,
): string {
  const text = optionalText(value, name, max)
  if (!text) throw new PollError(`${name} can't be empty.`, problem)
  return text
}

/**
 * Allows only web links, so a poll can't carry a `javascript:` URL. A login is
 * refused because it can disguise a link: `https://google.com@example.com`.
 */
function optionalUrl(value: unknown, index: number): string | null {
  const text = optionalText(value, 'A link', LIMITS.url)
  if (!text) return null
  const candidate = /^https?:\/\//i.test(text) ? text : `https://${text}`
  const url = URL.canParse(candidate) ? new URL(candidate) : null
  if (!url?.hostname.includes('.') || url.username || url.password) {
    throw new PollError(
      `Option ${index + 1}: "${text}" doesn't look like a web link.`,
      { index, field: 'url' },
    )
  }
  return url.href
}

export function isToken(value: unknown): value is string {
  return typeof value === 'string' && TOKEN.test(value)
}

export function parseNewPoll(input: unknown): NewPoll {
  const poll = record(input)
  const title = requiredText(poll.title, 'The title', LIMITS.title)
  const note = optionalText(poll.note, 'The note', LIMITS.pollNote)

  // Blank rows are skipped here, so errors still name the row the person sees.
  const options = list(poll.options, LIMITS.maxOptions).flatMap(
    (value, index): PollOption[] => {
      const option = record(value)
      const description = optionalText(
        option.description,
        'A description',
        LIMITS.description,
      )
      const url = optionalUrl(option.url, index)
      const name = `Option ${index + 1}`
      if (
        !description &&
        !url &&
        !optionalText(option.label, name, LIMITS.label)
      ) {
        return []
      }
      return [
        {
          id: `option-${index + 1}`,
          label: requiredText(option.label, name, LIMITS.label, {
            index,
            field: 'label',
          }),
          description,
          url,
        },
      ]
    },
  )
  if (options.length < LIMITS.minOptions) {
    throw new PollError(`Add at least ${LIMITS.minOptions} options.`)
  }
  return { title, note, options }
}

function parseChoices(value: unknown): Choice[] {
  return list(value, LIMITS.maxOptions).map((item) => {
    const choice = record(item)
    return {
      optionId: requiredText(choice.optionId, 'An option', LIMITS.label),
      note: optionalText(choice.note, 'A note', LIMITS.choiceNote),
    }
  })
}

export function parseSubmission(input: unknown): {
  shareToken: string
  response: NewResponse
} {
  const { shareToken, response: value } = record(input)
  const response = record(value)
  if (!isToken(shareToken)) throw new PollError('This poll no longer exists.')
  if (typeof response.id !== 'string' || !UUID.test(response.id)) {
    throw invalidRequest()
  }
  const ranked = parseChoices(response.ranked)
  if (ranked.length === 0) throw new PollError('Leave at least one option in.')
  return {
    shareToken,
    response: {
      id: response.id,
      name: optionalText(response.name, 'Your name', LIMITS.name),
      ranked,
      vetoed: parseChoices(response.vetoed),
    },
  }
}

/** A fair ballot places every option exactly once, either ranked or vetoed. */
export function assertCompleteBallot(
  options: PollOption[],
  { ranked, vetoed }: Pick<NewResponse, 'ranked' | 'vetoed'>,
) {
  const placed = [...ranked, ...vetoed].map((choice) => choice.optionId)
  const unique = new Set(placed)
  const complete =
    placed.length === options.length &&
    unique.size === options.length &&
    options.every((option) => unique.has(option.id))
  if (!complete) {
    throw new PollError('Rank or bench every option exactly once.')
  }
}
