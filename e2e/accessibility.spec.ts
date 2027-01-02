import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'
import type { Browser, Page } from '@playwright/test'
import {
  comeBack,
  openBallot,
  openCreatePage,
  openDeleteDialog,
  send,
  test,
} from './fixtures'

type Check = (page: Page, screen: string) => Promise<void>

/** Something measured halfway through an animation has the wrong size and colors. */
const animationsFinished = (page: Page) =>
  page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map((a) => a.finished)),
  )

/** Takes `checkScreen` through the main screens, including an error and a dialog. */
async function visitScreens(
  browser: Browser,
  poll: { results: Page; shareUrl: string },
  checkScreen: Check,
) {
  const check: Check = async (page, screen) => {
    await animationsFinished(page)
    await checkScreen(page, screen)
  }
  const { results, shareUrl } = poll
  await check(results, 'new poll')

  const ballot = await openBallot(browser, shareUrl, {
    viewport: results.viewportSize(),
    storageState: await results.context().storageState(),
    reducedMotion: 'reduce',
  })
  await ballot
    .getByRole('button', { name: /^Bench / })
    .first()
    .click()
  await ballot.getByLabel(/^Why not\?/).fill('Had it twice')
  await ballot.getByRole('button', { expanded: false }).first().click()
  await check(ballot, 'vote')
  await send(ballot)
  await expect(ballot.getByText('Vibes received.')).toBeVisible()
  await check(ballot, 'vote sent')

  await comeBack(results)
  await expect(results.getByText('1 vote so far')).toBeVisible()
  await check(results, 'results list')
  await results.getByTitle('Graph').click()
  await expect(results.getByText('Each block is a vote.')).toBeVisible()
  await check(results, 'results graph')
  await openDeleteDialog(results)
  await check(results, 'delete dialog')

  await ballot.goto('/nope')
  await check(ballot, 'not found')
  await openCreatePage(ballot)
  await ballot.getByLabel('What are we deciding?').fill('Dinner')
  await ballot.getByLabel('Option 1').first().fill('Tacos')
  await ballot.getByLabel('Option 2').first().fill('Pizza')
  await ballot.getByRole('button', { name: 'Details for option 2' }).click()
  await ballot.getByLabel('Link').nth(1).fill('nope')
  await ballot.getByRole('button', { name: 'Create poll' }).click()
  await expect(ballot.getByRole('alert')).toBeVisible()
  await check(ballot, 'create, with an error')
}

const hasNoViolations: Check = async (page, screen) => {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const found = violations.map(({ id, nodes }) => [
    id,
    ...nodes.map((node) => node.target.join(' ')),
  ])
  expect.soft(found, screen).toEqual([])
}

const fitsAndIsEasyToTap: Check = async (page, screen) => {
  const problems = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement
    const wide = scrollWidth > clientWidth ? [`${scrollWidth}px wide`] : []
    const targets =
      'a, button, summary, input:not(.sr-only), label:has(> input.sr-only)'
    const small = [...document.querySelectorAll<HTMLElement>(targets)]
      .map((element) => ({ element, box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0 && box.height > 0)
      .filter(({ box }) => box.width < 43.5 || box.height < 43.5)
      .map(
        ({ element, box }) =>
          `${element.textContent || element.ariaLabel}: ${box.width}x${box.height}`,
      )
    const styled = [...document.querySelectorAll<HTMLElement>('main *')].map(
      (element) => ({ element, style: getComputedStyle(element) }),
    )
    const cutOff = styled
      .filter(({ element }) => !element.matches('input'))
      .filter(({ style }) => style.textOverflow === 'ellipsis')
      .filter(({ element }) => element.scrollWidth > element.clientWidth)
      .map(({ element }) => `cut off: ${element.textContent}`)
    const pinned = styled
      .filter(({ style }) => style.position === 'sticky')
      .filter(({ element }) => element.offsetHeight > window.innerHeight / 4)
      .map(({ element }) => `covers the page: ${element.textContent}`)
    const brokenLabels = [...document.querySelectorAll('button')]
      .filter((button) => /^(Copy link|Share)$/.test(button.textContent.trim()))
      .filter((button) => button.offsetHeight > 50)
      .map((button) => `on two lines: ${button.textContent}`)
    return [...wide, ...small, ...cutOff, ...pinned, ...brokenLabels]
  })
  expect.soft(problems, screen).toEqual([])
}

/** Tabs through the page, expecting whatever has focus to be on screen and uncovered. */
const keepsFocusInView: Check = async (page, screen) => {
  const hidden: string[] = []
  await page.evaluate(() => {
    ;(document.activeElement as HTMLElement | null)?.blur()
    window.scrollTo(0, 0)
  })
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab')
    const focus = await page.evaluate(() => {
      const element = document.activeElement
      if (!element || element === document.body) return null
      const target = element.classList.contains('sr-only')
        ? (element.closest('label') ?? element)
        : element
      const box = target.getBoundingClientRect()
      const top = document.elementFromPoint(
        box.left + box.width / 2,
        box.top + box.height / 2,
      )
      return {
        name: element.ariaLabel || element.textContent || element.id,
        visible: Boolean(top && (target.contains(top) || top.contains(target))),
      }
    })
    if (!focus) break
    if (!focus.visible) hidden.push(focus.name)
  }
  expect.soft(hidden, screen).toEqual([])
}

test.use({ contextOptions: { reducedMotion: 'reduce' } })

test('a vote can be ranked, vetoed and sent with only the keyboard', async ({
  browser,
  poll,
}) => {
  const ballot = await openBallot(browser, poll.shareUrl)
  const button = (name: string) => ballot.getByRole('button', { name })
  const tabTo = async (name: string) => {
    for (let i = 0; i < 40; i++) {
      await ballot.keyboard.press('Tab')
      if (await button(name).evaluate((el) => el === document.activeElement))
        return
    }
    throw new Error(`Tab never reached "${name}"`)
  }

  await tabTo('Move Pizza up')
  await ballot.keyboard.press('Enter')
  await expect(ballot.getByText('Pizza is now 1 of 3.')).toBeAttached()
  await expect(button('Move Pizza up')).toBeFocused()

  await tabTo('Bench Tacos')
  await ballot.keyboard.press('Space')
  await expect(ballot.getByText('Tacos benched.')).toBeAttached()
  await expect(button('Bench Sushi')).toBeFocused()

  await tabTo('Send my vibes')
  await ballot.keyboard.press('Enter')
  await expect(
    ballot.getByRole('heading', { name: 'Vibes received.' }),
  ).toBeFocused()
  await expect(ballot.getByRole('listitem')).toHaveText([/Pizza/, /Sushi/])
  await expect(ballot.getByText('Benched: Tacos')).toBeVisible()
})

for (const theme of ['dark', 'light', 'date-night']) {
  test.describe(`in the ${theme} theme`, () => {
    test.beforeEach(({ context, baseURL }) =>
      context.addCookies([{ name: 'theme', value: theme, url: baseURL }]),
    )

    test('axe finds no violations', async ({ browser, poll }) => {
      await visitScreens(browser, poll, async (page, screen) => {
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
        await hasNoViolations(page, screen)
      })
    })
  })
}

// Zooming in leaves the page fewer pixels: 1280x720 at 200% is 640x360, and at 400% is 320 wide.
for (const [name, viewport] of [
  ['a 320px screen', { width: 320, height: 568 }],
  ['200% zoom', { width: 640, height: 360 }],
] as const) {
  test.describe(`at ${name}`, () => {
    test.use({
      viewport,
      labels: [
        'Donaudampfschifffahrtsgesellschaftskapitänsrestaurant',
        'The little noodle place around the corner from the old cinema',
        'Sushi',
      ],
    })

    test('everything fits, and can be tapped and focused', async ({
      browser,
      poll,
    }) => {
      await visitScreens(browser, poll, async (page, screen) => {
        await fitsAndIsEasyToTap(page, screen)
        await keepsFocusInView(page, screen)
      })
    })
  })
}
