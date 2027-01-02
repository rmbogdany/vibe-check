import { useHydrated } from '@tanstack/react-router'
import { useId } from 'react'
import type { ComponentProps } from 'react'

export function TextField({
  label,
  optional = false,
  hideLabel = false,
  className = '',
  ...props
}: ComponentProps<'input'> & {
  label: string
  optional?: boolean
  /** Only where something visible nearby already names the field. */
  hideLabel?: boolean
}) {
  const id = useId()
  const hydrated = useHydrated()
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={hideLabel ? 'sr-only' : 'mb-2 block text-sm font-semibold'}
      >
        {label}
        {optional && (
          <span className="font-normal text-muted"> (optional)</span>
        )}
      </label>
      {/* 16px text: iOS zooms the page into anything smaller. */}
      <input
        id={id}
        // React would wipe anything typed before it takes over the page.
        readOnly={!hydrated}
        className="min-h-12 w-full rounded-field border border-control bg-field px-4 py-2.5 text-base placeholder:text-muted aria-invalid:border-danger"
        {...props}
      />
    </div>
  )
}
