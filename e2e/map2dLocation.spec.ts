import { test, expect } from '@playwright/test'
import { advanceUntilArrived, completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { INITIAL_VILLAGES } from '../src/data/villages'
import { positionToCanvas } from '../src/ui/map2d/positionToCanvas'
import { hotspotToCanvas } from '../src/ui/scene2d/hotspotHit'
import { TALK_SPOT, hotspotsFor } from '../src/scene/location/locationDefs'

// Saltglass S14: under ?view=2d, arriving somewhere shows the location scene
// with its hotspots, and the talk hotspot opens the dialogue panel.
// `?debug=1` attaches __DUNE__.

/** Hagg is in walking range of Arrakeen at the start, and someone lives there. */
const TARGET_ID = 'hagg'

test('?view=2d: arrive at a place, click its talk hotspot, and the dialogue opens', async ({ page }) => {
  await page.goto('/?view=2d&debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)

  const target = INITIAL_VILLAGES.find(v => v.id === TARGET_ID)
  if (!target) throw new Error(`village ${TARGET_ID} missing from INITIAL_VILLAGES`)
  const canvas = page.locator('#scene-container canvas')
  const box = await canvas.boundingBox()
  if (!box) throw new Error('2D map canvas has no layout box')
  await canvas.click({ position: positionToCanvas(target.position, box.width, box.height) })
  await page.waitForFunction(() => window.__DUNE__?.player?.().state === 'traveling')
  await advanceUntilArrived(page, TARGET_ID)
  await page.waitForFunction(() => window.__DUNE__?.mode === 'location')

  // Someone lives at Hagg, so it offers a talk spot; placed as the page draws it.
  const talk = hotspotsFor(target.kind, true).find(s => s.id === TALK_SPOT)
  if (!talk) throw new Error(`no talk hotspot at ${TARGET_ID}`)
  await canvas.click({ position: hotspotToCanvas(talk, box.width, box.height) })

  await page.waitForFunction(() => window.__DUNE__?.mode === 'conversation')
  await expect(page.getByRole('button', { name: 'Close', exact: true })).toBeVisible()
})
