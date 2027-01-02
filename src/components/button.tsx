import type { ComponentProps, MouseEvent } from 'react'

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition aria-disabled:opacity-60'

const variants = {
  primary: 'bg-brand text-on-brand hover:brightness-110',
  secondary: 'border border-control text-text hover:bg-surface',
  danger: 'border border-danger text-danger hover:bg-danger/10',
  /** For use on a brand-colored background. */
  inverse: 'bg-on-brand text-brand focus-visible:outline-on-brand',
}

/** Shared with links that should look like buttons. */
export function buttonStyle(variant: keyof typeof variants, className = '') {
  return `${base} ${variants[variant]} ${className}`
}

type ButtonProps = ComponentProps<'button'> & {
  /** Ignores presses while something is in progress. */
  busy?: boolean
}

/**
 * A `disabled` button drops keyboard focus, which strands people if the action
 * then fails. A busy one keeps focus and does nothing when pressed.
 */
function whileBusy({ busy = false, onClick }: ButtonProps) {
  return {
    'aria-disabled': busy || undefined,
    onClick: busy
      ? (event: MouseEvent<HTMLButtonElement>) => event.preventDefault()
      : onClick,
  }
}

export function Button({
  variant = 'secondary',
  className,
  type = 'button',
  busy,
  onClick,
  ...props
}: ButtonProps & { variant?: keyof typeof variants }) {
  return (
    <button
      type={type}
      className={buttonStyle(variant, className)}
      {...whileBusy({ busy, onClick })}
      {...props}
    />
  )
}

/** The one main action on a page. */
export function BigButton({
  className = '',
  busy,
  onClick,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`w-full rounded-full bg-brand px-6 py-4 font-display text-xl font-extrabold text-on-brand shadow-[0_6px_0_var(--button-edge)] transition hover:brightness-110 active:translate-y-1 active:shadow-none aria-disabled:opacity-60 ${className}`}
      {...whileBusy({ busy, onClick })}
      {...props}
    />
  )
}

/** A square, thumb-sized button. `label` is its accessible name. */
export function IconButton({
  label,
  className = '',
  busy,
  onClick,
  ...props
}: ButtonProps & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`flex size-11 shrink-0 items-center justify-center rounded-full transition hover:bg-field aria-disabled:opacity-40 ${className}`}
      {...whileBusy({ busy, onClick })}
      {...props}
    />
  )
}
