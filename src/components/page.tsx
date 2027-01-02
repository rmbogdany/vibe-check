import type { ReactNode } from 'react'

export function PageHeader({
  title,
  intro,
}: {
  title: string
  intro?: ReactNode
}) {
  return (
    <header>
      <h1
        tabIndex={-1}
        className={`leading-tight ${title.length > 80 ? 'text-2xl sm:text-3xl' : 'text-4xl sm:text-5xl'}`}
      >
        {title}
      </h1>
      {intro && (
        <div className="mt-3 text-lg break-words text-muted">{intro}</div>
      )}
    </header>
  )
}

export function Page({
  title,
  intro,
  wide = false,
  children,
}: {
  title: string
  intro?: ReactNode
  wide?: boolean
  children?: ReactNode
}) {
  return (
    <main
      className={`mx-auto w-full flex-1 px-4 pt-6 pb-16 ${wide ? 'max-w-5xl' : 'max-w-xl'}`}
    >
      <PageHeader title={title} intro={intro} />
      <div className="mt-8">{children}</div>
    </main>
  )
}

export function Card({
  highlight = false,
  className = '',
  children,
}: {
  highlight?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <section
      className={`rounded-card border bg-surface p-5 ${highlight ? 'border-brand' : 'border-line'} ${className}`}
    >
      {children}
    </section>
  )
}

export function Alert({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p
      id={id}
      role="alert"
      className="rounded-field border border-danger p-4 text-sm font-semibold text-danger"
    >
      {children}
    </p>
  )
}
