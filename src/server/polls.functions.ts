import { createMiddleware, createServerFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'
import { env } from 'cloudflare:workers'
import { PollError } from '#/lib/polls'
import { isToken, parseNewPoll, parseSubmission } from '#/lib/validation'
import * as store from './poll-store'
import { visitorKey } from './visitor-key'

/** The app's whole API. TanStack Start rejects cross-site calls to these by default. */

/** Stops database and runtime details from reaching the browser. */
const hideInternalErrors = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    try {
      return await next()
    } catch (error) {
      if (error instanceof PollError) throw error
      console.error(error)
      throw new Error('Something went wrong on our end. Please try again.')
    }
  },
)

async function enforceLimit(limiter: RateLimit) {
  const key = visitorKey(getRequestHeader('cf-connecting-ip') ?? 'unknown')
  const { success } = await limiter.limit({ key })
  if (!success) {
    throw new PollError("That's a lot at once. Try again in a minute.")
  }
}

const limitCreating = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    await enforceLimit(env.CREATE_LIMITER)
    return next()
  },
)

const limitResponding = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    await enforceLimit(env.RESPOND_LIMITER)
    return next()
  },
)

/** A malformed token gets the same "not found" as an unknown one. */
const tokenOrNull = (input: unknown) => (isToken(input) ? input : null)

export const createPoll = createServerFn({ method: 'POST' })
  .middleware([hideInternalErrors, limitCreating])
  .validator(parseNewPoll)
  .handler(({ data }) => store.createPoll(env.DB, data))

export const getPoll = createServerFn({ method: 'GET' })
  .middleware([hideInternalErrors])
  .validator(tokenOrNull)
  .handler(({ data }) => (data ? store.findPoll(env.DB, data) : null))

export const getResults = createServerFn({ method: 'GET' })
  .middleware([hideInternalErrors])
  .validator(tokenOrNull)
  .handler(({ data }) => (data ? store.findResults(env.DB, data) : null))

export const submitResponse = createServerFn({ method: 'POST' })
  .middleware([hideInternalErrors, limitResponding])
  .validator(parseSubmission)
  .handler(async ({ data }) => ({
    saved: await store.addResponse(env.DB, data.shareToken, data.response),
  }))

export const deletePoll = createServerFn({ method: 'POST' })
  .middleware([hideInternalErrors, limitResponding])
  .validator(tokenOrNull)
  .handler(async ({ data }) => {
    if (data) await store.deletePoll(env.DB, data)
  })

export const pickWinner = createServerFn({ method: 'POST' })
  .middleware([hideInternalErrors, limitResponding])
  .validator(tokenOrNull)
  .handler(async ({ data }) => {
    if (data) await store.pickWinner(env.DB, data)
  })
