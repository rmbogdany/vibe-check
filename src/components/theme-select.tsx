import { ChevronDown, Palette } from 'lucide-react'
import { THEMES, applyTheme, toThemeId } from '#/lib/themes'
import type { ThemeId } from '#/lib/themes'

export function ThemeSelect({ initial }: { initial: ThemeId }) {
  return (
    <label className="flex items-center rounded-full border border-line px-3 text-muted hover:text-text has-focus-visible:outline-3 has-focus-visible:outline-brand">
      <span className="sr-only">Theme</span>
      <Palette aria-hidden className="size-4" />
      <select
        defaultValue={initial}
        onChange={(event) => applyTheme(toThemeId(event.target.value))}
        className="-mr-5 min-h-11 cursor-pointer appearance-none bg-transparent pr-7 pl-2 text-sm font-semibold outline-none"
      >
        {THEMES.map(({ id, name }) => (
          <option key={id} value={id} className="bg-surface text-text">
            {name}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none size-4" />
    </label>
  )
}
