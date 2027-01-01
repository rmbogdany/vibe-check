import { Heart, Moon, Sun } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { THEMES, applyTheme } from '#/lib/themes'
import type { ThemeId } from '#/lib/themes'

const ICONS: Record<ThemeId, LucideIcon> = {
  dark: Moon,
  light: Sun,
  'date-night': Heart,
}

/** Shows the current theme, and opens to the rest on hover, tap or keyboard focus. */
export function ThemeSelect({ initial }: { initial: ThemeId }) {
  const picker = useRef<HTMLFieldSetElement>(null)
  const [selected, setSelected] = useState(initial)
  const [open, setOpen] = useState(false)
  // The theme that was current on opening sits last, so it stays under the pointer.
  const [last, setLast] = useState(initial)
  const lastIndex = THEMES.findIndex((theme) => theme.id === last)

  const expand = () => {
    if (open) return
    setLast(selected)
    setOpen(true)
  }

  // Safari doesn't focus a tapped radio button, so blur alone can't close this.
  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!picker.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  return (
    <fieldset
      ref={picker}
      className="flex rounded-full border border-line bg-surface"
      onPointerEnter={(event) => event.pointerType !== 'touch' && expand()}
      onPointerLeave={(event) =>
        event.pointerType !== 'touch' && setOpen(false)
      }
      onClick={expand}
      onFocus={expand}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      // Pressing a label would blur the radio button and close this mid-click.
      onMouseDown={(event) => event.preventDefault()}
    >
      <legend className="sr-only">Theme</legend>
      {THEMES.map(({ id, name }, index) => {
        const Icon = ICONS[id]
        const shown = open || id === selected
        return (
          <label
            key={id}
            title={name}
            // Rotated rather than reordered, so arrow keys still follow the row.
            style={{
              order: (index - lastIndex - 1 + THEMES.length) % THEMES.length,
            }}
            className={`relative flex h-11 cursor-pointer items-center justify-center transition-all duration-200 ${
              shown ? 'w-11' : 'w-0 overflow-hidden opacity-0'
            }`}
          >
            <input
              type="radio"
              name="theme"
              value={id}
              checked={id === selected}
              onChange={() => {
                setSelected(id)
                applyTheme(id)
                expand()
              }}
              className="peer sr-only"
            />
            <span
              className={`flex size-9 shrink-0 items-center justify-center rounded-full transition peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand ${
                open && id === selected
                  ? 'bg-brand text-on-brand'
                  : 'text-muted hover:text-text'
              }`}
            >
              <Icon aria-hidden className="size-4" />
            </span>
            <span className="sr-only">{name}</span>
          </label>
        )
      })}
    </fieldset>
  )
}
