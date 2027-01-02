import { expect, test as base } from '@playwright/test'
import type { Browser, BrowserContextOptions, Page } from '@playwright/test'

type TestPoll = { results: Page; shareUrl: string; token: string }

/** Gives each visitor an address, so tests don't share the site's rate limits. */
const visitor = () => ({
  'cf-connecting-ip': `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 256)).join('.')}`,
})

export async function openCreatePage(page: Page) {
  await page.goto('/')
  await expect(page.getByLabel('What are we deciding?')).toBeEditable()
}

/** A poll of these options, deleted when the test ends. */
export const test = base.extend<{ labels: string[]; poll: TestPoll }>({
  labels: [['Tacos', 'Pizza', 'Sushi'], { option: true }],
  poll: async ({ page, labels }, use) => {
    await page.setExtraHTTPHeaders(visitor())
    await openCreatePage(page)
    await page.getByLabel('What are we deciding?').fill('Test dinner')
    for (const [index, label] of labels.entries()) {
      await page
        .getByLabel(`Option ${index + 1}`, { exact: false })
        .first()
        .fill(label)
    }
    await page.getByRole('button', { name: 'Create poll' }).click()
    await expect(page.getByText('Your poll is ready.')).toBeVisible()
    const link = page.getByLabel('Link for the group')
    await expect(link).toHaveValue(/^http/)
    const resultsUrl = page.url()
    await use({
      results: page,
      shareUrl: await link.inputValue(),
      token: resultsUrl.split('/').at(-1) ?? '',
    })
    await page.context().setOffline(false)
    await page.goto(resultsUrl)
    if (await page.getByText('Done with this poll?').isVisible()) {
      await deletePoll(page)
    }
  },
})

export async function openDeleteDialog(results: Page) {
  await expect(async () => {
    await results.getByRole('button', { name: 'Delete poll' }).click()
    await expect(results.getByRole('dialog')).toBeVisible({ timeout: 500 })
  }).toPass()
}

export async function deletePoll(results: Page) {
  await openDeleteDialog(results)
  await results.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(results.getByText('Poll deleted.')).toBeVisible()
}

export async function openBallot(
  browser: Browser,
  shareUrl: string,
  options: BrowserContextOptions = {},
) {
  const context = await browser.newContext({
    ...options,
    extraHTTPHeaders: visitor(),
  })
  const page = await context.newPage()
  await page.goto(shareUrl)
  await expect(page.getByLabel('Your name')).toBeEditable()
  return page
}

export const send = (ballot: Page) =>
  ballot.getByRole('button', { name: 'Send my vibes' }).click()

export const comeBack = (results: Page) =>
  results.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
