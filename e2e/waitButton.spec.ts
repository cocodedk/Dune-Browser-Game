import { test, expect } from '@playwright/test'
import { completeOpeningBriefing, enterGameFromTitle, reachFirstCrew } from './helpers'
import { WAIT_LABEL } from '../src/ui/waitCopy'
import { FIRST_DEADLINE_DAY } from '../src/game-engine/tithe/tithe'
import { WAIT_SPEED } from '../src/game-engine/pause'

// Saltglass S143: Wait runs the clock at top speed and drops back to the
// player's own speed at the next event or decision; here, the tithe card.

/** Game seconds in a day (TimeSystem.ts's DAY_SECONDS; importing it loads GameState's JSON). */
const DAY_SECONDS = 60
/** Game seconds left before the first tithe falls due when Wait is pressed. */
const LEAD_SECONDS = 20
/** At 1× the lead takes 20 s; at top speed 4 s. Half the slow time proves the speed-up. */
const CARD_TIMEOUT_MS = (LEAD_SECONDS * 1000) / 2

test('Wait runs at top speed and drops back to the player speed at the tithe card', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await reachFirstCrew(page)

  const slow = page.getByRole('button', { name: '1×' })
  const top = page.getByRole('button', { name: `${WAIT_SPEED}×` })
  const wait = page.getByRole('button', { name: WAIT_LABEL })
  await slow.click()
  await expect(slow).toHaveAttribute('aria-pressed', 'true')

  await page.evaluate(t => window.__DUNE__?.setTime?.(t), FIRST_DEADLINE_DAY * DAY_SECONDS - LEAD_SECONDS)
  // The skipped days run on the next frames; let them land before waiting.
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
  await wait.click()
  await expect(wait).toHaveAttribute('aria-pressed', 'true')
  await expect(top).toHaveAttribute('aria-pressed', 'true')

  await expect(page.getByRole('button', { name: 'Settle' })).toBeVisible({ timeout: CARD_TIMEOUT_MS })
  await expect(wait).toHaveAttribute('aria-pressed', 'false')
  await expect(wait).toBeDisabled()
  await expect(slow).toHaveAttribute('aria-pressed', 'true')
})
