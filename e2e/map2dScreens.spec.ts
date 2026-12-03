import { existsSync } from 'node:fs'
import { test, expect } from '@playwright/test'
import { completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { INITIAL_VILLAGES } from '../src/data/villages'
import { positionToCanvas } from '../src/ui/map2d/positionToCanvas'
import { MARKER_RADIUS_PX } from '../src/ui/map2d/mapStyle'
import { canvasBox, markerBoxes, overlaps, settleFrames } from './screens2dHelpers'

// Saltglass S120: 2D screen defects from the S118 play — map labels readable
// on the light sand, no Skip button over a marker, a paused trip says the
// clock is stopped, and no request for a sprite atlas the build did not ship.

/** The Morrow: in walking range of Port Lumen at the start, and named on the map. */
const TARGET_ID = 'morrow'
/** Port Lumen, where the player starts: named on the map from the first frame. */
const LABEL_ID = 'ninefathom'
/** A channel sum (R+G+B) under this is ink-dark; over LIGHT_SUM, salt-white halo. */
const DARK_SUM = 200
const LIGHT_SUM = 650
/** Shares of a label's box: dark letters, and the light halo round them (the old white-on-sand labels had little). */
const MIN_DARK_SHARE = 0.1
const MIN_LIGHT_SHARE = 0.25
/** The label box sampled under a marker: gap plus one 13px line, and a short name's width. */
const LABEL_TOP_GAP_PX = 4
const LABEL_SAMPLE_HEIGHT_PX = 14
const LABEL_SAMPLE_HALF_WIDTH_PX = 30

test('?view=2d: the map loads no sprite atlas and draws dark labels on the sand', async ({ page }) => {
  const atlasRequests: string[] = []
  page.on('request', r => { if (r.url().includes('assets/sprites/atlas')) atlasRequests.push(r.url()) })
  await page.goto('/?view=2d&debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await settleFrames(page)
  // Once the art batch ships both atlas files, the build requests them on purpose.
  const atlasShipped = ['public/assets/sprites/atlas.json', 'public/assets/sprites/atlas.png'].every(f => existsSync(f))
  if (!atlasShipped) expect(atlasRequests).toEqual([])

  const labelled = INITIAL_VILLAGES.find(v => v.id === LABEL_ID)
  if (!labelled) throw new Error(`village ${LABEL_ID} missing from INITIAL_VILLAGES`)
  const box = await canvasBox(page)
  const p = positionToCanvas(labelled.position, box.width, box.height)
  const shares = await page.evaluate(({ x, y, half, h, darkSum, lightSum }) => {
    const canvas = document.querySelector<HTMLCanvasElement>('#scene-container canvas')
    const data = canvas?.getContext('2d')?.getImageData(x - half, y, half * 2, h).data
    if (!data) throw new Error('2D canvas has no pixels')
    let dark = 0
    let light = 0
    for (let i = 0; i < data.length; i += 4) {
      const sum = data[i] + data[i + 1] + data[i + 2]
      if (sum < darkSum) dark++
      else if (sum > lightSum) light++
    }
    const pixels = data.length / 4
    return { dark: dark / pixels, light: light / pixels }
  }, { x: Math.round(p.x), y: Math.round(p.y + MARKER_RADIUS_PX + LABEL_TOP_GAP_PX), half: LABEL_SAMPLE_HALF_WIDTH_PX, h: LABEL_SAMPLE_HEIGHT_PX, darkSum: DARK_SUM, lightSum: LIGHT_SUM })
  expect(shares.dark).toBeGreaterThan(MIN_DARK_SHARE)
  expect(shares.light).toBeGreaterThan(MIN_LIGHT_SHARE)
})

test('?view=2d: a paused trip says the clock is stopped, and Skip covers no marker', async ({ page }) => {
  await page.goto('/?view=2d&debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await page.getByRole('button', { name: '0×', exact: true }).click()

  const target = INITIAL_VILLAGES.find(v => v.id === TARGET_ID)
  if (!target) throw new Error(`village ${TARGET_ID} missing from INITIAL_VILLAGES`)
  const box = await canvasBox(page)
  await page.locator('#scene-container canvas').click({ position: positionToCanvas(target.position, box.width, box.height) })
  await page.waitForFunction(() => window.__DUNE__?.player?.().state === 'traveling')

  const hint = page.getByRole('status').filter({ hasText: /clock is stopped/ })
  await expect(hint).toBeVisible()
  const skip = page.getByRole('button', { name: /^Skip/ })
  const rows = [await skip.boundingBox(), await hint.boundingBox()]
  for (const row of rows) {
    if (!row) throw new Error('Skip row has no layout box')
    for (const marker of markerBoxes(box)) expect(overlaps(row, marker)).toBe(false)
  }

  await page.getByRole('button', { name: '1×', exact: true }).click()
  await expect(hint).toHaveCount(0)
})
