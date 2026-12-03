import { test, expect, type Page } from '@playwright/test'
import { advanceUntilArrived, chooseReply, completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { settleFrames } from './screens2dHelpers'

// Saltglass S141: while a box is open, messages stack just below it, so
// the speaker's name and portrait at its top edge are never covered.

interface Edges { top: number; bottom: number }

/** The top and bottom edge of every element matching `selector`. */
async function edges(page: Page, selector: string): Promise<Edges[]> {
  return page.evaluate(sel => [...document.querySelectorAll(sel)].map(el => {
    const r = el.getBoundingClientRect()
    return { top: r.top, bottom: r.bottom }
  }), selector)
}

test('during the arrival dialogue a travel message does not overlap the box', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await page.waitForFunction(() => window.__DUNE__?.mode !== 'conversation')
  await chooseReply(page, /The Morrow/)
  await advanceUntilArrived(page, 'morrow')
  await page.getByRole('button', { name: /^The Tern's Keel/ }).dispatchEvent('click')
  await advanceUntilArrived(page, 'terns_keel')

  // Harrow's conversation opens as the arrival message lands.
  await expect(page.locator('[data-center-frame]')).toBeVisible()
  await expect(page.locator('[data-message]').first()).toBeVisible()
  await settleFrames(page)
  const [box] = await edges(page, '[data-center-frame]')
  const messages = await edges(page, '[data-message]')
  expect(messages.length).toBeGreaterThan(0)
  const viewportHeight = await page.evaluate(() => window.innerHeight)
  for (const m of messages) {
    expect(m.top).toBeGreaterThanOrEqual(box.bottom)
    expect(m.bottom).toBeLessThanOrEqual(viewportHeight)
  }
})
