import { test, expect, type Page } from '@playwright/test'
import { chooseReply, enterGameFromTitle, completeOpeningBriefing, advanceUntilArrived } from './helpers'
import { waitFrames } from './waits'

// Remediation W3h: both package critics' biggest gap (pause) plus the
// blind-play acceptance-4 failure at The Morrow (stale location panel), each
// proven through production UI — no `giveHarvester`-shaped debug bridge,
// only the debug handle's own read-only `worldTime` (the same affordance
// every other opening spec already uses for elapsed-time assertions).

/** Frames the clock must sit still for while paused. */
const FROZEN_FRAMES = 10
/** Frames for a pause or resume to take effect before the first reading. */
const SETTLE_FRAMES = 2

const worldTime = (page: Page): Promise<number> => page.evaluate(() => window.__DUNE__?.worldTime ?? -1)

/** The clock stays put across FROZEN_FRAMES frames; returns where it stopped. */
async function expectFrozen(page: Page): Promise<number> {
  await waitFrames(page, SETTLE_FRAMES)
  const stopped = await worldTime(page)
  await waitFrames(page, FROZEN_FRAMES)
  expect(await worldTime(page)).toBe(stopped)
  return stopped
}

// The spacebar legs moved here from a second test (S169): opening10 proves
// the key flips the 0× button; this proves the clock itself stops and runs.
test('pause halts worldTime and unpause resumes it, by the button and by the spacebar', async ({ page }) => {
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  // Clears briefingPending (pause.ts) — the clock is otherwise frozen for
  // the whole opening morning regardless of the manual pause under test.
  await completeOpeningBriefing(page)
  await page.getByRole('button', { name: '5×' }).click()

  const pauseBtn = page.getByRole('button', { name: '0×' })
  await expect(pauseBtn).toBeVisible()

  await pauseBtn.click()
  const byButton = await expectFrozen(page)
  await pauseBtn.click() // unpause
  await expect.poll(() => worldTime(page)).toBeGreaterThan(byButton)

  await page.keyboard.press('Space')
  const byKey = await expectFrozen(page)
  await page.keyboard.press('Space')
  await expect.poll(() => worldTime(page)).toBeGreaterThan(byKey)
})

// Acceptance-4 failure at The Morrow (blind-play L266): the location panel used
// to stay pinned to Port Lumen on arrival there because nothing but
// DialogueSystem's own 'dialogue:started' ever updated `selectedVillage`,
// and The Morrow — unlike Red Wall/Tabr — auto-opens no dialogue on arrival.
// TravelSystem.ts's checkTravelArrival now selects on every arrival.
test('arriving at The Morrow selects it in the panel with a DOM Speak/resident path, no canvas click', async ({ page }) => {
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)

  await chooseReply(page, /The Morrow/)
  await advanceUntilArrived(page, 'morrow')

  await expect(page.getByRole('heading', { name: 'The Morrow', exact: true })).toBeVisible()
  await expect(page.locator('text=PEOPLE HERE')).toBeVisible()
  await expect(page.getByRole('button', { name: /Joss/ })).toBeVisible()
})
