import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { THEMES } from '#/lib/themes'

const css = readFileSync('src/styles/themes.css', 'utf8')

function readTokens(theme: string): Record<string, string> {
  const block = css.split(`[data-theme='${theme}'] {`)[1]?.split('}')[0] ?? ''
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]),
  )
}

/** WCAG 2 contrast ratio between two #rrggbb colors. */
function contrast(first = '', second = '') {
  const [light, dark] = [first, second]
    .map((hex) => {
      const [r, g, b] = [1, 3, 5].map((start) => {
        const channel = parseInt(hex.slice(start, start + 2), 16) / 255
        return channel <= 0.04045
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
    })
    .sort((a, b) => b - a)
  return (light! + 0.05) / (dark! + 0.05)
}

const backgrounds = ['canvas', 'glow-start', 'glow-end', 'surface', 'field']
const TEXT = 4.5
const CONTROLS = 3

describe.each(THEMES)('$name theme', ({ id }) => {
  const tokens = readTokens(id)

  it('defines every token', () => {
    expect(Object.keys(tokens)).toEqual(Object.keys(readTokens('dark')))
  })

  it.each(['text', 'text-muted', 'brand', 'accent', 'danger'])(
    'keeps %s readable on every background',
    (color) => {
      for (const background of backgrounds) {
        const ratio = contrast(tokens[color], tokens[background])
        expect(ratio, `on ${background}`).toBeGreaterThanOrEqual(TEXT)
      }
    },
  )

  it('keeps every color in the results graph visible', () => {
    for (const color of ['brand', 'place-2', 'place-3']) {
      const ratio = contrast(tokens[color], tokens.surface)
      expect(ratio, color).toBeGreaterThanOrEqual(CONTROLS)
    }
  })

  it('keeps button text readable and control outlines visible', () => {
    expect(contrast(tokens['on-brand'], tokens.brand)).toBeGreaterThan(TEXT)
    for (const background of ['canvas', 'surface', 'field']) {
      const ratio = contrast(tokens.control, tokens[background])
      expect(ratio, `on ${background}`).toBeGreaterThanOrEqual(CONTROLS)
    }
  })
})
