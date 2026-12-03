import { test, expect, type Page } from '@playwright/test'
import { chooseReply, clickButton, enterGameFromTitle, completeOpeningBriefing, advanceUntilArrived } from './helpers'
import { TRUST_MET_COPY } from '../src/ui/objectiveCopy'

// Saltglass S129: the small screen defects the second independent replay
// found (docs/PRD/saltglass/06-replay-2-report.md).

/** Matches coachMarks.spec.ts: the longest opening walk in the suite. */
const WALK_TIMEOUT_MS = 60000
/** Game minutes at which day 12's tribute decision opens (coachMarks.spec.ts). */
const TITHE_TIME = 12 * 60 + 1

async function twoFrames(page: Page): Promise<void> {
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
}

async function walkToTernsKeelTrust(page: Page): Promise<void> {
  await chooseReply(page, /The Morrow/)
  await advanceUntilArrived(page, 'morrow')
  await page.getByRole('button', { name: /^The Tern's Keel/ }).dispatchEvent('click')
  await advanceUntilArrived(page, 'terns_keel')
  await chooseReply(page, /fair exchange/i)
  await chooseReply(page, /Agreed/i)
}

/** Every problem with the visible coach tag: off the window, or over text
 * that is not its own. Empty when the tag sits clear. */
async function tagProblems(page: Page, key: string): Promise<string[]> {
  await twoFrames(page)
  return page.evaluate(k => {
    const tag = document.querySelector<HTMLElement>(`[data-coach-tag="${k}"]`)
    if (!tag || getComputedStyle(tag).visibility !== 'visible') return [`${k}: no visible tag`]
    const a = tag.getBoundingClientRect()
    const problems: string[] = []
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight
    if (a.left < 0 || a.top < 0 || a.right > vw || a.bottom > vh) problems.push(`${k}: leaves the window`)
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent?.trim()
      const parent = n.parentElement
      if (!text || !parent || tag.contains(parent) || getComputedStyle(parent).visibility !== 'visible') continue
      const range = document.createRange()
      range.selectNodeContents(n)
      for (const b of range.getClientRects()) {
        if (b.width === 0 || b.height === 0) continue
        if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) {
          problems.push(`${k} covers "${text}"`)
          break
        }
      }
    }
    return problems
  }, key)
}

test('the objective banner moves on to the pledge once trust reaches 60', async ({ page }) => {
  test.setTimeout(WALK_TIMEOUT_MS)
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await walkToTernsKeelTrust(page)
  await expect(page.getByTestId('objective-title')).toHaveText(TRUST_MET_COPY.title)
})

test('the side panel lists no people while the player is under way', async ({ page }) => {
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await chooseReply(page, /The Morrow/)
  // One read, so the state and the panel are seen in the same moment; the
  // poll lets the panel catch up with the trip's first tick.
  await expect.poll(() => page.evaluate(() => window.__DUNE__?.player?.().state === 'traveling'
    ? document.body.innerText.includes('PEOPLE HERE') : 'not under way')).toBe(false)
})

test('known destinations keep each name on one line, clear of its neighbours', async ({ page }) => {
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  // Port Lumen: The Tern's Keel's row carries the long out-of-range refusal.
  await expect(page.getByRole('button', { name: /^The Tern's Keel/ })).toBeDisabled()
  const problems = await page.evaluate(() => {
    const found: string[] = []
    for (const row of document.querySelectorAll<HTMLElement>('[data-coach^="destination-"]')) {
      const r = row.getBoundingClientRect()
      const name = row.querySelector('span')
      if (!name) continue
      const range = document.createRange()
      range.selectNodeContents(name)
      // One line: every piece of the name (it can be two text nodes) on one top.
      const tops = new Set([...range.getClientRects()].map(b => Math.round(b.top)))
      if (tops.size !== 1) found.push(`"${name.textContent}" wraps`)
      for (const child of row.querySelectorAll('span, div')) {
        const c = child.getBoundingClientRect()
        const out = c.top < r.top || c.bottom > r.bottom || c.left < r.left || c.right > r.right
        if (out) found.push(`"${child.textContent}" spills out of its row`)
      }
    }
    return found
  })
  expect(problems).toEqual([])
})

test('coach-mark tags stay inside the window and cover no text', async ({ page }) => {
  test.setTimeout(WALK_TIMEOUT_MS)
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await chooseReply(page, /The Morrow/)
  await advanceUntilArrived(page, 'morrow')
  await expect.poll(() => tagProblems(page, 'destination-terns_keel')).toEqual([])
  await page.getByRole('button', { name: /^The Tern's Keel/ }).dispatchEvent('click')
  await advanceUntilArrived(page, 'terns_keel')
  await chooseReply(page, /fair exchange/i)
  await chooseReply(page, /Agreed/i)
  await page.locator('[data-coach="pledge-button"]').scrollIntoViewIfNeeded()
  await expect.poll(() => tagProblems(page, 'pledge-button')).toEqual([])
  await clickButton(page, 'Pledge the clan', false)
  await clickButton(page, 'Pledge')
  await page.locator('[data-coach="crew-panel"]').scrollIntoViewIfNeeded()
  await expect.poll(() => tagProblems(page, 'crew-panel')).toEqual([])
  await clickButton(page, "Tern's Keel Pan", false)
  await clickButton(page, 'Issue order')
  await expect.poll(() => tagProblems(page, 'tithe-ledger')).toEqual([])
  await page.evaluate(t => window.__DUNE__?.setTime?.(t), TITHE_TIME)
  await expect.poll(() => tagProblems(page, 'settle-button')).toEqual([])
})
