import { test, expect, type Page } from '@playwright/test'
import { advanceUntilArrived, chooseReply, clickButton, completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { MESSAGE_CLEAR_MS } from '../src/ui/toastPolicy'
import { CENTRE_TOLERANCE_PX, overlaps, settleFrames, type Box } from './screens2dHelpers'

// Saltglass S140: every message and the objective banner sit on the same
// centre line as the S132 boxes, an open box never hides a message, and a
// message clears itself after MESSAGE_CLEAR_MS.

/** Time allowed past MESSAGE_CLEAR_MS for the timer and the next render. */
const CLEAR_SLACK_MS = 500
/** How often the clear check looks. */
const POLL_MS = 100

interface Placed { dx: number; z: number; box: Box }

/** Every element matching `selector`: its centre's offset from the viewport centre, its layer and its box. */
async function placed(page: Page, selector: string): Promise<Placed[]> {
  return page.evaluate(sel => [...document.querySelectorAll(sel)].map(el => {
    const r = el.getBoundingClientRect()
    let z = 0
    for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
      const v = Number(getComputedStyle(n).zIndex)
      if (Number.isFinite(v)) z = v
    }
    return { dx: r.x + r.width / 2 - window.innerWidth / 2, z, box: { x: r.x, y: r.y, width: r.width, height: r.height } }
  }), selector)
}

function expectOnCentreLine(items: Placed[]): void {
  for (const item of items) expect(Math.abs(item.dx)).toBeLessThanOrEqual(CENTRE_TOLERANCE_PX)
}

test('messages and the objective banner share the boxes\' centre; a message clears itself', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await page.waitForFunction(() => window.__DUNE__?.mode !== 'conversation')

  await chooseReply(page, /The Morrow/)
  const travel = page.locator('[data-message]', { hasText: 'Traveling to The Morrow' })
  await expect(travel).toBeVisible()
  const shownAt = Date.now()
  expectOnCentreLine(await placed(page, '[data-message]'))
  expectOnCentreLine(await placed(page, '[data-objective-banner]'))
  // Polled every POLL_MS: toHaveCount's own back-off reaches 1s steps.
  await expect.poll(() => travel.count(), { timeout: MESSAGE_CLEAR_MS + CLEAR_SLACK_MS, intervals: [POLL_MS] }).toBe(0)
  expect(Date.now() - shownAt).toBeLessThanOrEqual(MESSAGE_CLEAR_MS + CLEAR_SLACK_MS)

  await advanceUntilArrived(page, 'morrow')
  await page.getByRole('button', { name: /^The Tern's Keel/ }).dispatchEvent('click')
  await advanceUntilArrived(page, 'terns_keel')
  await chooseReply(page, /fair exchange/i)
  await chooseReply(page, /Agreed/i)
  await clickButton(page, "Pledge The Tern's Keel")
  await clickButton(page, 'Pledge')
  // The first-harvest card opens as the pledge message arrives.
  await expect(page.getByRole('button', { name: 'Send them to work' })).toBeVisible()
  await expect(page.locator('[data-message]').first()).toBeVisible()
  await settleFrames(page)
  const [frame] = await placed(page, '[data-center-frame]')
  const messages = await placed(page, '[data-message]')
  expectOnCentreLine([frame, ...messages, ...await placed(page, '[data-objective-banner]')])
  // Where a message and the box meet, the message is drawn on top.
  for (const m of messages) if (overlaps(m.box, frame.box)) expect(m.z).toBeGreaterThan(frame.z)
})
