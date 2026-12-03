import { test, expect } from '@playwright/test'
import { completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { INITIAL_VILLAGES } from '../src/data/villages'
import { positionToCanvas } from '../src/ui/map2d/positionToCanvas'

// Saltglass S01: ?view=2d swaps the 3D renderer for a plain 2D canvas map,
// and a click on a marker goes through the same dispatchPick as the 3D scene.

const TARGET_ID = 'ninefathom'

test('?view=2d shows the 2D map and a marker click selects that village', async ({ page }) => {
  await page.goto('/?view=2d')
  await enterGameFromTitle(page)
  // The game loop runs under ?view=2d (S08), so the opening briefing opens
  // over the map; finish it before clicking a marker.
  await completeOpeningBriefing(page)

  const canvas = page.locator('#scene-container canvas')
  await expect(canvas).toBeVisible()

  const target = INITIAL_VILLAGES.find(v => v.id === TARGET_ID)
  if (!target) throw new Error(`village ${TARGET_ID} missing from INITIAL_VILLAGES`)
  const box = await canvas.boundingBox()
  if (!box) throw new Error('2D map canvas has no layout box')

  const heading = page.getByRole('heading', { name: target.name })
  await expect(heading).toHaveCount(0)
  await canvas.click({ position: positionToCanvas(target.position, box.width, box.height) })

  await expect(heading).toBeVisible()
})
