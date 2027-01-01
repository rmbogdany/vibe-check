/** The keyboard shortcut that bookmarks a page, or null on phones and tablets, which have none. */
export function bookmarkShortcut({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>) {
  const isMac = userAgent.includes('Macintosh')
  // An iPad says it's a Mac, but no Mac has a touchscreen.
  if (/iPhone|iPad|Android/.test(userAgent) || (isMac && maxTouchPoints > 1)) {
    return null
  }
  return isMac ? '⌘ D' : 'Ctrl + D'
}
