import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRoute,
  useRouter,
} from '@tanstack/react-router'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { ThemeSelect } from '#/components/theme-select'
import { focusHeading } from '#/lib/focus-heading'
import { getTheme, toThemeId } from '#/lib/themes'
import appCss from '#/styles/app.css?url'

const TITLE = 'Vibe Check: get the plan out of the group chat'
const DESCRIPTION =
  "Share a link, everyone ranks the options and vetoes the hard no's, and Vibe Check picks the winner. No accounts needed."

export const Route = createRootRoute({
  loader: () => getTheme(),
  staleTime: Infinity,
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: TITLE },
      { name: 'description', content: DESCRIPTION },
      { property: 'og:title', content: TITLE },
      { property: 'og:description', content: DESCRIPTION },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
    ],
  }),
  shellComponent: Document,
  component: Layout,
})

function Document({ children }: { children: ReactNode }) {
  const theme = toThemeId(Route.useLoaderData())
  return (
    <html lang="en" data-theme={theme}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

function Layout() {
  const theme = toThemeId(Route.useLoaderData())
  useFocusHeadingAfterNavigation()
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 pt-4">
        <Link
          to="/"
          className="mr-auto flex min-h-11 items-center font-display text-lg font-extrabold text-brand"
        >
          Vibe Check
        </Link>
        <ThemeSelect initial={theme} />
        {import.meta.env.DEV && (
          <a
            href="/debug"
            className="flex min-h-11 items-center text-sm font-semibold underline-offset-4 hover:underline"
          >
            Debug
          </a>
        )}
      </header>
      <Outlet />
    </div>
  )
}

/** In-app navigation is silent to screen readers unless focus moves to the new page. */
function useFocusHeadingAfterNavigation() {
  const router = useRouter()
  useEffect(
    () =>
      router.subscribe('onRendered', ({ fromLocation, pathChanged }) => {
        if (fromLocation && pathChanged) focusHeading()
      }),
    [router],
  )
}
