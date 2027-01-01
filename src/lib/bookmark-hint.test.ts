import { describe, expect, it } from 'vitest'
import { bookmarkShortcut } from './bookmark-hint'

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'

describe('bookmarkShortcut', () => {
  it.each([
    ['a Mac', MAC, 0, '⌘ D'],
    ['Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 10, 'Ctrl + D'],
    ['an iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', 5, null],
    ['an iPad posing as a Mac', MAC, 5, null],
    ['Android', 'Mozilla/5.0 (Linux; Android 15)', 5, null],
  ])('fits %s', (_device, userAgent, maxTouchPoints, expected) => {
    expect(bookmarkShortcut({ userAgent, maxTouchPoints })).toBe(expected)
  })
})
