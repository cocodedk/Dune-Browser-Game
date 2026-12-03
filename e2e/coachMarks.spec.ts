import { test, expect, type Page } from '@playwright/test'
import { chooseReply, clickButton, enterGameFromTitle, completeOpeningBriefing, advanceUntilArrived } from './helpers'

// Saltglass S121: one placement rule keeps every coach mark off other
// controls and off disabled targets. At each opening step this measures the
// mark's tag (label + dismiss, `data-coach-tag`) against every button and
// input on screen. The outline is not measured: it wraps its target by
// design, and a panel target (crew panel, ledger) holds buttons of its own.

/** What the tag must leave uncovered: the same controls coachMarkDom.ts names. */
const CONTROLS = 'button, input, select, textarea, a[href], [role="button"]'
/** The longest opening walk in the suite; opening11.spec.ts uses the same budget. */
const WALK_TIMEOUT_MS = 60000
/** Game minutes at which day 12's tribute decision opens (opening4.spec.ts). */
const TITHE_TIME = 12 * 60 + 1

interface MarkReport { shown: string[]; hits: string[]; disabledTargets: string[] }

async function markReport(page: Page): Promise<MarkReport> {
  // Two frames so the mark has measured and placed itself.
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  return page.evaluate(controlSelector => {
    const tags = [...document.querySelectorAll<HTMLElement>('[data-coach-tag]')]
      .filter(t => getComputedStyle(t).visibility === 'visible')
    const controls = [...document.querySelectorAll<HTMLElement>(controlSelector)]
    const report = { shown: [] as string[], hits: [] as string[], disabledTargets: [] as string[] }
    for (const tag of tags) {
      const key = tag.dataset.coachTag ?? ''
      report.shown.push(key)
      if (document.querySelector(`[data-coach="${key}"]`)?.matches(':disabled')) report.disabledTargets.push(key)
      const a = tag.getBoundingClientRect()
      for (const c of controls) {
        if (tag.contains(c)) continue
        const b = c.getBoundingClientRect()
        if (b.width === 0 || b.height === 0) continue
        const overlap = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
        if (overlap) report.hits.push(`${key} covers "${c.textContent?.trim() || c.tagName}"`)
      }
    }
    return report
  }, CONTROLS)
}

/** The step's mark is shown, points at an enabled target and covers nothing.
 * The target is scrolled into view first, as a player would: a target below
 * the command column's fold has no on-screen side for its tag. */
async function expectClearMark(page: Page, key: string): Promise<void> {
  await page.locator(`[data-coach="${key}"]`).scrollIntoViewIfNeeded()
  await expect.poll(async () => (await markReport(page)).shown).toEqual([key])
  const report = await markReport(page)
  expect(report.hits).toEqual([])
  expect(report.disabledTargets).toEqual([])
}

test('at each opening step the coach mark covers no button or input and never points at a disabled row', async ({ page }) => {
  test.setTimeout(WALK_TIMEOUT_MS)
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)

  // Port Lumen: the starred Tern's Keel row is out of walking range, so no
  // mark points at it.
  const keel = page.getByRole('button', { name: /^The Tern's Keel/ })
  await expect(keel).toContainText('★')
  await expect(keel).toBeDisabled()
  expect((await markReport(page)).shown).toEqual([])

  await chooseReply(page, /The Morrow/)
  await advanceUntilArrived(page, 'hagg')
  await expectClearMark(page, 'destination-red_wall_sietch')

  await page.getByRole('button', { name: /^The Tern's Keel/ }).dispatchEvent('click')
  await advanceUntilArrived(page, 'red_wall_sietch')
  await chooseReply(page, /fair exchange/i)
  await chooseReply(page, /Agreed/i)
  await expectClearMark(page, 'pledge-button')

  await clickButton(page, 'Pledge the clan', false)
  await clickButton(page, 'Pledge')
  await expectClearMark(page, 'crew-panel')

  await clickButton(page, 'Red Wall Pan', false)
  await clickButton(page, 'Issue order')
  await expectClearMark(page, 'quota-ledger')

  await page.evaluate(t => window.__DUNE__?.setTime?.(t), TITHE_TIME)
  await expect(page.getByRole('button', { name: 'Settle' })).toBeVisible()
  await expectClearMark(page, 'settle-button')
})
