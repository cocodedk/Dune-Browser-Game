import { test, expect } from '@playwright/test'
import { completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { INITIAL_VILLAGES } from '../src/data/villages'
import { positionToCanvas } from '../src/ui/map2d/positionToCanvas'
import { UNKNOWN_PLACE_HINT } from '../src/ui/map2d/mapLabels'

// Saltglass S136: the pointer over an undiscovered place shows one line on
// what to do about it; over a known place it shows nothing.

test('hovering an unknown place says how to find it', async ({ page }) => {
  await page.goto('/?view=2d')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)

  const canvas = page.locator('#scene-container canvas')
  const box = await canvas.boundingBox()
  if (!box) throw new Error('2D map canvas has no layout box')
  const at = (id: string) => positionToCanvas(INITIAL_VILLAGES.find(v => v.id === id)!.position, box.width, box.height)
  const unknown = INITIAL_VILLAGES.find(v => !v.discovered)!
  const hint = page.getByRole('tooltip')

  await canvas.hover({ position: at(unknown.id) })
  await expect(hint).toHaveText(UNKNOWN_PLACE_HINT)

  await canvas.hover({ position: at('port_lumen') })
  await expect(hint).toHaveCount(0)
})
