import { test, expect } from '@playwright/test'
import { clickButton, completeOpeningBriefing, enterGameFromTitle, reachFirstCrew } from './helpers'
import { MESSAGE_CLEAR_MS } from '../src/ui/toastPolicy'
import { MOMENT_BANNER } from '../src/ui/moments'
import { CENTRE_TOLERANCE_PX } from './screens2dHelpers'

// Saltglass S137: paying the tithe in full shows its own banner on the
// boxes' centre line, and the banner clears itself like any message.

/** Time allowed past MESSAGE_CLEAR_MS for the timer and the next render. */
const CLEAR_SLACK_MS = 500
/** How often the clear check looks. */
const POLL_MS = 100
/** Day 12 plus one game-second: the Q1 tithe falls due. */
const TITHE_DUE_TIME = 12 * 60 + 1

test('paying the tithe in full shows a centred banner that clears itself', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await reachFirstCrew(page)

  await page.evaluate(t => window.__DUNE__?.setTime?.(t), TITHE_DUE_TIME)
  await expect(page.getByRole('button', { name: 'Settle' })).toBeVisible()
  await expect(page.locator('[data-moment="tithe"]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Pay in full \(/ }), 'canary: one crew covers the Q1 tithe').toBeVisible()
  await clickButton(page, 'Pay in full (', false)
  await clickButton(page, 'Settle')

  const banner = page.locator('[data-moment="tithe"]')
  await expect(banner).toHaveText(MOMENT_BANNER.tithe)
  const shownAt = Date.now()
  const dx = await banner.evaluate(el => {
    const r = el.getBoundingClientRect()
    return r.x + r.width / 2 - window.innerWidth / 2
  })
  expect(Math.abs(dx)).toBeLessThanOrEqual(CENTRE_TOLERANCE_PX)
  await expect.poll(() => banner.count(), { timeout: MESSAGE_CLEAR_MS + CLEAR_SLACK_MS, intervals: [POLL_MS] }).toBe(0)
  expect(Date.now() - shownAt).toBeLessThanOrEqual(MESSAGE_CLEAR_MS + CLEAR_SLACK_MS)
})
