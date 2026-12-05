import { test, expect, type Page } from '@playwright/test'
import { advanceUntilArrived, chooseReply, clickButton, completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { GIFT_SPOT, hotspotsFor, LEAVE_SPOT, PLEDGE_SPOT, TALK_SPOT } from '../src/scene/location/locationDefs'
import { HOTSPOT_RADIUS_PX, hotspotToCanvas } from '../src/ui/scene2d/hotspotHit'
import { DEFER_LABEL } from '../src/ui/centreGuidanceCopy'
import { iconScale } from '../src/ui/sprites/pixelIcon'
import { DEPART_ICON, GIFT_ICON, ICON_COLOURS, ICON_GRID_SIZE, PLEDGE_ICON, SPEAK_ICON } from '../src/ui/sprites/spotIconGrids'
import { canvasBox, settleFrames } from './screens2dHelpers'

// Saltglass S160, S160b: at a clan place, Gift, Speak, Depart and Pledge each
// draw their own pixel icon inside the hotspot ring: every painted cell of
// each grid shows its colour where drawPixelIcon puts it.

/** Canvas pixels per grid pixel, and half the drawn icon's side. */
const SCALE = iconScale(HOTSPOT_RADIUS_PX)
const ICON_HALF_PX = (ICON_GRID_SIZE * SCALE) / 2
/** The close-up's margin around the spots, in hotspot radii, and its width as a share of the canvas. */
const CLOSE_MARGIN_RADII = 3
const CLOSE_SHARE = 0.4

/** Painted cells of `grid` drawn at (x, y) whose centre pixel is not their colour. */
async function wrongCells(page: Page, grid: readonly string[], x: number, y: number): Promise<string[]> {
  return page.evaluate(({ grid, colours, left, top, scale }) => {
    const canvas = document.querySelector<HTMLCanvasElement>('#scene-container canvas')
    const ctx = canvas?.getContext('2d')
    if (!ctx) throw new Error('2D canvas has no context')
    const wrong: string[] = []
    grid.forEach((row, r) => [...row].forEach((ch, c) => {
      const hex = colours[ch]
      if (!hex) return
      const mid = Math.floor(scale / 2)
      const [red, green, blue] = ctx.getImageData(left + c * scale + mid, top + r * scale + mid, 1, 1).data
      const want = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
      if (red !== want[0] || green !== want[1] || blue !== want[2]) wrong.push(`row ${r} col ${c}`)
    }))
    return wrong
  }, { grid, colours: ICON_COLOURS, left: Math.round(x - ICON_HALF_PX), top: Math.round(y - ICON_HALF_PX), scale: SCALE })
}

test('?view=2d: Gift, Speak, Depart and Pledge draw their own icons at a clan place', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.goto('/?view=2d&debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await page.waitForFunction(() => window.__DUNE__?.mode !== 'conversation')
  await chooseReply(page, /The Morrow/)
  await advanceUntilArrived(page, 'morrow')
  await page.waitForFunction(() => window.__DUNE__?.mode !== 'conversation')
  await page.getByRole('button', { name: /^The Tern's Keel/ }).dispatchEvent('click')
  await advanceUntilArrived(page, 'terns_keel')
  await chooseReply(page, /fair exchange/i)
  await chooseReply(page, /Agreed/i)
  await page.waitForFunction(() => window.__DUNE__?.mode === 'location')
  // Put the pledge card away, so Speak is in view.
  await clickButton(page, DEFER_LABEL)
  await settleFrames(page)

  const box = await canvasBox(page)
  const spots = hotspotsFor('wreck', true, { pledge: true, gift: true })
  const at = (id: string) => {
    const spot = spots.find(s => s.id === id)
    if (!spot) throw new Error(`no ${id} spot`)
    return hotspotToCanvas(spot, box.width, box.height)
  }
  const margin = HOTSPOT_RADIUS_PX * CLOSE_MARGIN_RADII
  const top = at(TALK_SPOT).y - margin
  const clip = { x: box.x + at(GIFT_SPOT).x - margin, y: box.y + top, width: box.width * CLOSE_SHARE, height: at(LEAVE_SPOT).y - top + margin }
  await page.screenshot({ path: info.outputPath('spot-icons.png') })
  await page.screenshot({ path: info.outputPath('spot-icons-close.png'), clip })

  const icons: Array<[string, readonly string[]]> = [[GIFT_SPOT, GIFT_ICON], [TALK_SPOT, SPEAK_ICON], [LEAVE_SPOT, DEPART_ICON], [PLEDGE_SPOT, PLEDGE_ICON]]
  for (const [id, grid] of icons) {
    const p = at(id)
    expect(await wrongCells(page, grid, p.x, p.y), id).toEqual([])
  }
})
