import { createServerFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'

export const THEMES = [
  { id: 'dark', name: 'Dark' },
  { id: 'light', name: 'Light' },
  { id: 'date-night', name: 'Date night' },
] as const

export type ThemeId = (typeof THEMES)[number]['id']

const COOKIE = 'theme'
const ONE_YEAR = 31_536_000

export function toThemeId(value: unknown): ThemeId {
  return THEMES.find((theme) => theme.id === value)?.id ?? 'dark'
}

/** Read on the server, so the first paint already uses the right theme. */
export const getTheme = createServerFn({ method: 'GET' }).handler(() =>
  toThemeId(getCookie(COOKIE)),
)

export function applyTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id
  document.cookie = `${COOKIE}=${id}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax`
}
