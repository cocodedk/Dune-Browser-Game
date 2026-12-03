import { test, expect, type Page } from '@playwright/test'
import { advanceUntilArrived, completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { INITIAL_VILLAGES } from '../src/data/villages'
import { positionToCanvas } from '../src/ui/map2d/positionToCanvas'
import { hotspotToCanvas } from '../src/ui/scene2d/hotspotHit'
import { TALK_SPOT, hotspotsFor } from '../src/scene/location/locationDefs'
import { INITIAL_CHARACTERS } from '../src/data/characters'

// Saltglass S14: under ?view=2d, arriving somewhere shows the location scene
// with its hotspots, and the talk hotspot opens the dialogue panel.
// S15: in conversation the scene stays behind the panel, dimmed, and the
// panel shows its portrait (label box or PNG).
// S92: the place's sprite stands large behind the panel as a camp backdrop,
// and the portrait slot falls back to a drawn frame (role img, named).
// `?debug=1` attaches __DUNE__.

/** The Morrow is in walking range of Port Lumen at the start, and someone lives there. */
const TARGET_ID = 'morrow'

/** Sum of the RGB channels of the canvas's top-left pixel. */
async function cornerBrightness(page: Page): Promise<number> {
  return page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#scene-container canvas')
    const data = canvas?.getContext('2d')?.getImageData(1, 1, 1, 1).data
    if (!data) throw new Error('2D canvas has no pixels')
    return data[0] + data[1] + data[2]
  })
}

test('?view=2d: arrive at a place, click its talk hotspot, and the dialogue opens', async ({ page }, info) => {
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

  // Someone lives at The Morrow, so it offers a talk spot; placed as the page draws it.
  const talk = hotspotsFor(target.kind, true).find(s => s.id === TALK_SPOT)
  if (!talk) throw new Error(`no talk hotspot at ${TARGET_ID}`)
  // The mode flips after that frame's paint; wait two frames for the scene.
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  const litBrightness = await cornerBrightness(page)
  await canvas.click({ position: hotspotToCanvas(talk, box.width, box.height) })

  await page.waitForFunction(() => window.__DUNE__?.mode === 'conversation')
  await expect(page.getByRole('button', { name: 'Close', exact: true })).toBeVisible()

  // The portrait slot is a resident's drawn frame or their PNG, named either way.
  const names = INITIAL_CHARACTERS.filter(c => c.locationId === TARGET_ID).map(c => c.name.toUpperCase())
  expect(names.length).toBeGreaterThan(0)
  const portrait = page.getByRole('img', { name: new RegExp(names.join('|')) })
  await expect(portrait.first()).toBeVisible()
  // Either a dropped-in PNG has loaded, or the frame is drawn: its canvas has painted pixels.
  await expect.poll(() => page.evaluate(() => {
    const image = document.querySelector<HTMLImageElement>('img[src*="assets/portraits/"]')
    if (image?.complete && image.naturalWidth > 0) return true
    const frame = document.querySelector<HTMLCanvasElement>('canvas[role="img"]')
    const data = frame?.getContext('2d')?.getImageData(0, 0, frame.width, frame.height).data ?? []
    return Array.from(data).some((v, i) => i % 4 === 3 && v > 0)
  })).toBe(true)
  await page.screenshot({ path: info.outputPath('conversation.png') })
  // The location scene is still drawn behind the panel, only darker.
  await expect.poll(() => cornerBrightness(page)).toBeLessThan(litBrightness)
})
