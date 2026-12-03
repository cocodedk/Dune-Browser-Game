import { test, expect } from '@playwright/test'
import { advanceUntilArrived, completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { INITIAL_VILLAGES } from '../src/data/villages'
import { positionToCanvas } from '../src/ui/map2d/positionToCanvas'

// Saltglass S12: under ?view=2d a trip picked on the map runs to the end —
// the player marker follows the engine's travel progress, and the trip ends
// when the engine says the player arrived. `?debug=1` attaches __DUNE__.

/** The Morrow is the one place in walking range of Port Lumen at the start. */
const TARGET_ID = 'morrow'

test('?view=2d: pick a reachable village on the map and the player reaches it', async ({ page }) => {
  await page.goto('/?view=2d&debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)

  const target = INITIAL_VILLAGES.find(v => v.id === TARGET_ID)
  if (!target) throw new Error(`village ${TARGET_ID} missing from INITIAL_VILLAGES`)
  const canvas = page.locator('#scene-container canvas')
  const box = await canvas.boundingBox()
  if (!box) throw new Error('2D map canvas has no layout box')
  // A pick on a reachable place starts the trip (dispatchPick, as in 3D).
  await canvas.click({ position: positionToCanvas(target.position, box.width, box.height) })

  await page.waitForFunction(() => window.__DUNE__?.player?.().state === 'traveling')
  await advanceUntilArrived(page, TARGET_ID)
  await expect.poll(() => page.evaluate(() => window.__DUNE__?.player?.().state)).toBe('idle')
})
