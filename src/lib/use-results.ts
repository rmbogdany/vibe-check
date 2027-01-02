import { useEffect, useState } from 'react'
import type { PollResults } from '#/lib/polls'
import { getResults } from '#/server/polls.functions'

/**
 * Keeps a poll's results current. It asks for the results alone, because
 * reloading the route would also refetch the theme, and would replace the page
 * with an error if the connection dropped.
 */
export function useResults(resultsToken: string, loaded: PollResults) {
  const [results, setResults] = useState<PollResults | null>(loaded)
  const [outdated, setOutdated] = useState(false)

  useEffect(() => setResults(loaded), [loaded])

  /** Returns whether it worked. If it didn't, the last results stay up. */
  const refresh = async () => {
    try {
      setResults(await getResults({ data: resultsToken }))
      setOutdated(false)
      return true
    } catch {
      setOutdated(true)
      return false
    }
  }

  // Loads new votes when someone comes back from the group chat.
  useEffect(() => {
    const onReturn = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onReturn)
    return () => document.removeEventListener('visibilitychange', onReturn)
  }, [resultsToken])

  /** `results` is null if the poll has been deleted or has expired. */
  return { results, outdated, refresh }
}
