import { test, expect, type Page } from '@playwright/test'
import {
  chooseReply, clickButton, enterGameFromTitle, completeOpeningBriefing,
  advanceUntilArrived, reachFirstCrew,
} from './helpers'
import { actCostLine } from '../src/ui/SettlementModal.helpers'
import { createTitheState, settleTithe } from '../src/game-engine/tithe/tithe'

// Chunk W3e's browser scenario (03-opening-experience.md "Teaching
// sequence" Beats 6-7): the Tabr gift dilemma, the loyalty climb through
// two gifts, a second pledge and crew, the day-12 settlement's patience
// preview, and the Fenring/Thufir debrief. Split from opening2.spec.ts
// (W3d), which the 200-line cap left no room for this in — reachFirstCrew
// (e2e/helpers.ts) now carries that file's Beats 3-5 leg for both specs.

/** Reads the settlement modal's due/stock figures straight from the DOM — a
 * canary: if a future balance change drops stock back under due, this fails
 * loudly instead of the full/minimum preview assertions below silently
 * collapsing into two identical bands. */
async function settlementFigures(page: Page): Promise<{ due: number; stock: number }> {
  return page.evaluate(() => {
    const spans = [...document.querySelectorAll('span')]
    const due = Number(spans.find(s => s.textContent?.trim() === 'due')?.nextElementSibling?.textContent)
    // The modal renders last, after the status bar and ledger's same label.
    const stock = Number([...spans].reverse().find(s => s.textContent?.trim() === 'your saltglass')?.nextElementSibling?.textContent)
    return { due, stock }
  })
}

test('Tabr dilemma, gift climb, second crew, settlement preview, and the Q1 debrief all move through production UI', async ({ page }) => {
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await reachFirstCrew(page) // Beats 3-5: Red Wall pledged, first crew harvesting

  // Travel: Red Wall -> Tabr (adjacent — one hop, no waypoint).
  const tabrAtRedWall = page.getByRole('button', { name: /^Saint Ebba(?! Shallows)/ })
  await tabrAtRedWall.dispatchEvent('click')
  await advanceUntilArrived(page, 'saint_ebba')

  // Beat 6: story/tabr_dilemma auto-opens once, unprompted, on arrival.
  await expect(page.locator('text=Isra').first()).toBeVisible()

  // Decline path: close it early — legal per 03 ("must not script the
  // decision"), unlike Beat 4's mandatory trust exchange.
  await clickButton(page, '×')
  await expect.poll(() => page.evaluate(() => window.__DUNE__?.player?.().inDialogue)).toBe(false)

  // Tabr seeds at loyalty 45 (data/wrecks.ts) — visible before any gift.
  await expect(page.locator('text=Trust 45 / need 60')).toBeVisible()

  // Recovery row (a): "Attempts pledge below 60 loyalty | Control disabled
  // with current/required loyalty and at least one valid recovery route."
  // Current/required is the line just asserted; the control and its route
  // are asserted here, before either gift is spent.
  await expect(page.getByRole('button', { name: /Pledge the clan of Saint Ebba/ })).toBeDisabled()
  await expect(page.locator('text=/offer a gift, to raise their trust/')).toBeVisible()

  // Gift twice via GiftPanel (clickButton pattern) — +8 loyalty each time.
  await clickButton(page, 'Gift saltglass (20)')
  await expect(page.locator('text=Trust 53 / need 60')).toBeVisible()
  await clickButton(page, 'Gift saltglass (20)')
  await expect(page.locator('text=Trust 61 / need 60')).toBeVisible() // >= 60: pledge now legal

  // Pledge Tabr — second crew.
  await clickButton(page, 'Pledge the clan', false)
  await clickButton(page, 'Pledge')
  await expect(page.getByText('Saint Ebba', { exact: true }).first()).toBeVisible() // CrewCard's home village name

  // Order the second crew to its own recommended field — nth=1: both crews'
  // cards list every discovered field, and this one is the Tabr crew's
  // second-in-document-order card (Trap 2).
  await clickButton(page, 'Saint Ebba Shallows', false, 1)
  await clickButton(page, 'Issue order')

  // W4f closure: the giveHarvester debug bridge is GONE — after W4e's
  // authored retune two crews clear Q1's 90 due honestly by day 12
  // (cycleTwo.test.ts's own invest-line measurement), so this scenario now
  // proves the real economy end to end with no state mutation.

  // Advance to day 12 — the setTime pattern (progress.md Round 9). Waits on
  // the Settle button specifically, not "Tithe Ledger" text — that
  // heading also names TitheLedger's always-mounted panel, which would make
  // this resolve immediately, before the day-12 boundary actually runs.
  await page.evaluate(t => window.__DUNE__?.setTime?.(t), 12 * 60 + 1)
  await expect(page.getByRole('button', { name: 'Settle' })).toBeVisible()

  const { due, stock } = await settlementFigures(page)
  expect(stock).toBeGreaterThanOrEqual(due) // canary: covers Q1 in full (two real crews, no debug bridge)

  // S122: a typed amount above the maximum is clamped to it (stock >= due, so max = due).
  const amountInput = page.locator('input[type="number"]')
  await amountInput.fill('200')
  await expect(amountInput).toHaveValue(String(due))

  // The patience preview varies with the selected amount, BEFORE confirming.
  await clickButton(page, 'Pay in full (', false)
  const fullText = await page.getByText(/^Your amount —/).textContent()
  await clickButton(page, 'Pay the smallest part (', false)
  const minText = await page.getByText(/^Your amount —/).textContent()
  expect(fullText).not.toBe(minText)
  expect(fullText).toContain('restored')
  expect(minText).toContain('added to the next tithe')
  // S144: under each choice, one line on what it means for finishing act 1.
  const fullLine = actCostLine(settleTithe(createTitheState(), due), 'act1', 0) ?? ''
  const partLine = actCostLine(settleTithe(createTitheState(), 0), 'act1', 0) ?? ''
  await expect(page.getByText(fullLine, { exact: true })).toHaveCount(1)
  await expect(page.getByText(partLine, { exact: true })).toHaveCount(1)

  // Settle in full.
  await clickButton(page, 'Pay in full (', false)
  await clickButton(page, 'Settle')

  // No victory overlay interrupts play (03 Beat 7 / task reading: nothing
  // like it exists on the opening-completion path).
  await expect(page.locator('text=The concession is yours')).toHaveCount(0)
  await expect(page.locator('text=Your house falls')).toHaveCount(0)

  // Beat 7's debrief: Fenring's state-specific line, then Thufir's summary.
  await expect(page.locator('text=Auditor Sable Venn').first()).toBeVisible()
  await chooseReply(page, /Go on/i)
  await expect(page.locator('text=Castellan Brannock').first()).toBeVisible()
  await chooseReply(page, /Understood/i)

  // The objective surface moves past the opening chain, to Act 1's next
  // action (Saltglass S143): the next tithe, met or not.
  await expect(page.getByTestId('objective-title')).toHaveText(/fall short of the next tithe|Pay the next tithe in full/)
})
