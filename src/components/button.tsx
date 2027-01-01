import type { ComponentProps } from 'react'

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:opacity-60'

const variants = {
  primary: 'bg-brand text-on-brand hover:brightness-110',
  secondary: 'border border-control text-text hover:bg-surface',
  danger: 'border border-danger text-danger hover:bg-danger/10',
}

/** Shared with links that should look like buttons. */
export function buttonStyle(variant: keyof typeof variants, className = '') {
  return `${base} ${variants[variant]} ${className}`
}

export function Button({
  variant = 'secondary',
  className,
  type = 'button',
  ...props
}: ComponentProps<'button'> & { variant?: keyof typeof variants }) {
  return (
    <button
      type={type}
      className={buttonStyle(variant, className)}
      {...props}
    />
  )
}

/** The one main action on a page. */
export function BigButton({
  className = '',
  ...props
}: ComponentProps<'button'>) {
  return (
    <button
      className={`w-full rounded-full bg-brand px-6 py-4 font-display text-xl font-extrabold text-on-brand shadow-[0_6px_0_var(--button-edge)] transition hover:brightness-110 active:translate-y-1 active:shadow-none disabled:opacity-60 ${className}`}
      {...props}
    />
  )
}

/** A square, thumb-sized button. `label` is its accessible name. */
export function IconButton({
  label,
  className = '',
  ...props
}: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`flex size-11 shrink-0 items-center justify-center rounded-full transition hover:bg-field disabled:opacity-60 aria-disabled:opacity-40 ${className}`}
      {...props}
    />
  )
}
