import { expect } from '@playwright/test'
import {
  comeBack,
  deletePoll,
  openBallot,
  openCreatePage,
  send,
  test,
} from './fixtures'

test('a resent vote replaces one that saved without the voter knowing', async ({
  browser,
  poll,
}) => {
  const ballot = await openBallot(browser, poll.shareUrl)
  let failed = false
  await ballot.route('**/_serverFn/**', async (route) => {
    if (failed) return route.continue()
    failed = true
    await route.fetch()
    await route.abort('connectionreset')
  })
  await send(ballot)
  await expect(ballot.getByRole('alert')).toContainText("Couldn't connect")
  await expect(
    ballot.getByRole('button', { name: 'Send my vibes' }),
  ).toBeFocused()

  await ballot.getByRole('button', { name: 'Move Pizza up' }).click()
  await send(ballot)
  await expect(ballot.getByText('Vibes received.')).toBeVisible()

  await comeBack(poll.results)
  await expect(poll.results.getByText('1 vote so far')).toBeVisible()
  await expect(
    poll.results.getByRole('heading', { level: 3 }).first(),
  ).toHaveText('Pizza')
})

test('a sent vote can be edited, with a reason for a veto', async ({
  browser,
  poll,
}) => {
  const ballot = await openBallot(browser, poll.shareUrl)
  await send(ballot)
  await ballot.getByRole('button', { name: 'Edit my vote' }).click()
  await expect(ballot.getByRole('heading', { level: 1 })).toBeFocused()
  await ballot.getByRole('button', { name: 'Bench Tacos' }).click()
  await ballot.getByLabel(/Why not\? Your note on Tacos/).fill('Had it twice')
  await send(ballot)
  await expect(ballot.getByText('Benched: Tacos')).toBeVisible()

  await comeBack(poll.results)
  await expect(poll.results.getByText('1 vote so far')).toBeVisible()
  await expect(poll.results.getByText('Out, 1 veto')).toBeVisible()
  await expect(poll.results.getByText('“Had it twice”')).toBeVisible()
})

test('results stay up without a connection, and their address stays copyable', async ({
  browser,
  poll: { results, shareUrl },
}) => {
  const ballot = await openBallot(browser, shareUrl)
  await send(ballot)
  await expect(ballot.getByText('Vibes received.')).toBeVisible()
  const requests: string[] = []
  results.on('request', (request) => requests.push(request.url()))
  await comeBack(results)
  await expect(results.getByText('The vibe is')).toBeVisible()
  expect(requests).toHaveLength(1)
  await expect(
    results.getByRole('button', { name: 'Copy address' }),
  ).toBeVisible()

  await results.context().setOffline(true)
  await comeBack(results)
  await expect(results.getByText("Couldn't check for new ones")).toBeVisible()
  await expect(results.getByText('The vibe is')).toBeVisible()

  await results.context().setOffline(false)
  await results.getByRole('button', { name: 'Refresh votes' }).click()
  await expect(results.getByText("Couldn't check for new ones")).toBeHidden()
})

test('the respond page never learns the results address', async ({ poll }) => {
  const opened = poll.results.waitForEvent('popup')
  await poll.results.getByRole('link', { name: /Add your own vote/ }).click()
  const ballot = await opened
  await expect(ballot.getByLabel('Your name')).toBeEditable()
  expect(await ballot.evaluate(() => document.referrer)).toBe('')
  expect(await ballot.content()).not.toContain(poll.token)
})

test('a poll deleted mid-vote leads somewhere', async ({ browser, poll }) => {
  const ballot = await openBallot(browser, poll.shareUrl)
  await deletePoll(poll.results)
  await send(ballot)
  await expect(
    ballot.getByRole('heading', { name: 'This poll is gone.' }),
  ).toBeFocused()
  await ballot.getByRole('link', { name: 'Make a poll' }).click()
  await expect(ballot.getByLabel('What are we deciding?')).toBeVisible()

  await poll.results.reload()
  await expect(poll.results).toHaveTitle('Results unavailable · Vibe Check')
})

test('a bad link opens the folded field that needs fixing', async ({
  page,
}) => {
  await openCreatePage(page)
  await page.getByLabel('What are we deciding?').fill('Dinner')
  await page.getByLabel('Option 1').first().fill('Tacos')
  await page.getByLabel('Option 2').first().fill('Pizza')
  const details = page.getByRole('button', { name: 'Details for option 2' })
  const link = page.getByLabel('Link').nth(1)
  await details.click()
  await link.fill('nope')
  await details.click()
  await expect(link).toBeHidden()

  await page.getByRole('button', { name: 'Create poll' }).click()
  await expect(page.getByRole('alert')).toContainText('Option 2: "nope"')
  await expect(link).toBeFocused()
  await expect(link).toHaveAttribute('aria-invalid', 'true')
})

test('an unknown address says so', async ({ page }) => {
  const response = await page.goto('/nope')
  expect(response?.status()).toBe(404)
  await expect(page).toHaveTitle('Page not found · Vibe Check')
  await expect(page.getByRole('link', { name: 'Make a poll' })).toBeVisible()
})
