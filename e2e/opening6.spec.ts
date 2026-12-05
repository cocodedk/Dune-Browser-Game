import { test, expect } from '@playwright/test'
import { chooseReply, clickButton, enterGameFromTitle, completeOpeningBriefing, reachFirstCrew } from './helpers'
import { MESSAGE_CLEAR_MS } from '../src/ui/toastPolicy'
import { MOMENT_BANNER } from '../src/ui/moments'
import { CENTRE_TOLERANCE_PX } from './screens2dHelpers'
import { pageNow, reloadAndContinue } from './waits'

// Chunk W3g: browser scenario #2 (03-opening-experience.md "Browser
// scenarios" — "The reserve line through Q1 settlement and opening
// autosave"). reachFirstCrew (e2e/helpers.ts) carries Beats 3-5 (Red Wall
// pledged, one crew harvesting); this scenario adds no second pledge — the
// reserve line, `opening-reserve-line`'s own branch — then settles Q1 and
// proves the resulting autosave through the title's own Continue button,
// not a raw hash/IndexedDB read (that proof already exists in opening4
// .spec.ts's settlement-reload test).
//
// It also carries S137's tithe banner (moved here from moments.spec.ts in
// S169, which walked the same path): paying in full shows the banner on the
// boxes' centre line, and it clears itself like any message.

/** Time allowed past MESSAGE_CLEAR_MS for the timer and the next render. */
const CLEAR_SLACK_MS = 500
/** How often the clear check looks. */
const POLL_MS = 100

test('reserve line settles Q1 with one crew, and the opening autosave survives a reload via Continue', async ({ page }) => {
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await reachFirstCrew(page) // Red Wall pledged, one crew harvesting — no second pledge

  // Reserve line: exactly one crew — Tabr was never visited.
  await expect(page.locator("text=The Tern's Keel").first()).toBeVisible()
  await expect(page.locator('text=saint_ebba')).toHaveCount(0)

  await page.evaluate(t => window.__DUNE__?.setTime?.(t), 12 * 60 + 1)
  await expect(page.getByRole('button', { name: 'Settle' })).toBeVisible()
  const banner = page.locator('[data-moment="tithe"]')
  await expect(banner).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Pay in full \(/ }), 'canary: one crew covers the Q1 tithe').toBeVisible()

  // Reserve line lands FULL (WP04 chunk W4e's yield-lever retune — stock
  // now clears the 90 due by day 12; pre-retune this was PARTIAL and used
  // "Pay all you hold", not "Pay in full" — see W3h finding 3b/F3 for that label
  // rule, still correct, just landing on the other branch now).
  await clickButton(page, 'Pay in full (', false)
  const beforeSettle = await pageNow(page)
  await clickButton(page, 'Settle')

  await expect(banner).toHaveText(MOMENT_BANNER.tithe)
  const shownAt = Date.now()
  const dx = await banner.evaluate(el => {
    const r = el.getBoundingClientRect()
    return r.x + r.width / 2 - window.innerWidth / 2
  })
  expect(Math.abs(dx)).toBeLessThanOrEqual(CENTRE_TOLERANCE_PX)
  await expect.poll(() => banner.count(), { timeout: MESSAGE_CLEAR_MS + CLEAR_SLACK_MS, intervals: [POLL_MS] }).toBe(0)
  expect(Date.now() - shownAt).toBeLessThanOrEqual(MESSAGE_CLEAR_MS + CLEAR_SLACK_MS)

  // Beat 7's debrief opens, whichever band the reserve line lands in —
  // walked past rather than asserted on: opening-q1-debrief.ts's reply text
  // ("Go on." / "Understood.") is identical across all three bands.
  await expect(page.locator('text=Auditor Sable Venn').first()).toBeVisible()
  await chooseReply(page, /Go on/i)
  await expect(page.locator('text=Castellan Brannock').first()).toBeVisible()
  await chooseReply(page, /Understood/i)

  await expect(page.getByTestId('objective-title')).toHaveText(/fall short of the next tithe|Pay the next tithe in full/)
  // Autosave proof (03 recovery row (f) + Beat 7: "Q1 completion sets
  // opening.complete, autosaves..."): reload straight to the title screen —
  // Continue existing IS the probeSave proof (TitleScreen.tsx's own
  // persistence.ts's probeSave() read), not a raw hash comparison.
  //
  // Race-invariant assertions only, deliberately: `world.pendingSettlement`
  // and OPENING_COMPLETE_FLAG are both cleared/set SYNCHRONOUSLY inside
  // runSettleCommand, before onSettle's fire-and-forget saveGame() even
  // starts its IndexedDB write (commandHandlers.ts) — every possible save
  // snapshot already reflects both. The debrief dialogue itself is NOT
  // asserted after reload for the same reason in reverse: q1Debrief.ts's
  // per-tick hook can race that same save, so which exact dialogue state (if
  // any) got captured is not guaranteed run to run.
  // reloadAndContinue waits for the settle's own save row (onSettle's
  // fire-and-forget write), not the earlier pending-settlement autosave.
  await reloadAndContinue(page, beforeSettle)

  // Not stuck mid-decision, and the opening chain still reads complete.
  await expect(page.getByRole('button', { name: 'Settle' })).toHaveCount(0)
  await expect(page.getByTestId('objective-title')).toHaveText(/fall short of the next tithe|Pay the next tithe in full/)
})
