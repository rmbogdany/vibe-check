import { createFileRoute, notFound } from '@tanstack/react-router'

/** Any address no other route claims. It exists to give the "not found" page its own title. */
export const Route = createFileRoute('/$')({
  loader: () => {
    throw notFound()
  },
  head: () => ({
    meta: [
      { title: 'Page not found · Vibe Check' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
})
