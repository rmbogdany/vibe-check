/** `fetch` reports a lost connection as a TypeError with a browser-specific message. */
export function errorMessage(error: unknown) {
  if (error instanceof Error && !(error instanceof TypeError)) {
    return error.message
  }
  return "Couldn't connect. Check your internet and try again."
}
