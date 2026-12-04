import { test, expect, type Page } from '@playwright/test'
import { advanceUntilArrived, chooseReply, clickButton, completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { GIFT_SPOT, hotspotsFor, LEAVE_SPOT, TALK_SPOT } from '../src/scene/location/locationDefs'
import { HOTSPOT_RADIUS_PX, hotspotToCanvas } from '../src/ui/scene2d/hotspotHit'
import { DEFER_LABEL } from '../src/ui/centreGuidanceCopy'
import { palette } from '../src/ui/theme'
import { iconScale } from '../src/ui/sprites/pixelIcon'
import { ICON_GRID_SIZE } from '../src/ui/sprites/spotIconGrids'
import { canvasBox, settleFrames } from './screens2dHelpers'

// Saltglass S160: at a clan place, Gift, Speak and Depart each draw their own
// pixel icon inside the hotspot ring: each shows its own main colour.

/** Half the drawn icon's side, in canvas pixels. */
const ICON_HALF_PX = (ICON_GRID_SIZE * iconScale(HOTSPOT_RADIUS_PX)) / 2
/** The close-up's margin around the spots, in hotspot radii, and its width as a share of the canvas. */
const CLOSE_MARGIN_RADII = 3
const CLOSE_SHARE = 0.4
/** Pixels of an icon's main colour that prove it was drawn, well under its real count. */
const MIN_MAIN_PIXELS = 40

/** How many pixels in the icon square at (x, y) are exactly `hex`. */
async function countColour(page: Page, x: number, y: number, hex: string): Promise<number> {
  return page.evaluate(({ x, y, half, hex }) => {
    const canvas = document.querySelector<HTMLCanvasElement>('#scene-container canvas')
    const data = canvas?.getContext('2d')?.getImageData(x - half, y - half, half * 2, half * 2).data
    if (!data) throw new Error('2D canvas has no pixels')
    const want = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
    let n = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] === want[0] && data[i + 1] === want[1] && data[i + 2] === want[2]) n++
    }
    return n
  }, { x: Math.round(x), y: Math.round(y), half: ICON_HALF_PX, hex })
}

test('?view=2d: Gift, Speak and Depart draw their own icons at a clan place', async ({ page }, info) => {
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

  const main: Array<[string, string]> = [[GIFT_SPOT, palette.rustRed], [TALK_SPOT, palette.saltWhite], [LEAVE_SPOT, palette.amberGlass]]
  for (const [id, colour] of main) {
    const p = at(id)
    expect(await countColour(page, p.x, p.y, colour), id).toBeGreaterThan(MIN_MAIN_PIXELS)
  }
})
