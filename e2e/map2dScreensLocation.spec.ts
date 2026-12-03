import { test, expect, type Page } from '@playwright/test'
import { advanceUntilArrived, chooseReply, clickButton, completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { hotspotsFor, LEAVE_SPOT, TALK_SPOT } from '../src/scene/location/locationDefs'
import { HOTSPOT_RADIUS_PX, hotspotToCanvas } from '../src/ui/scene2d/hotspotHit'
import { DEFER_LABEL } from '../src/ui/centreGuidanceCopy'
import { INITIAL_VILLAGES } from '../src/data/villages'
import { POST_OPENING_PLACEHOLDER } from '../src/ui/objectiveCopy'
import { canvasBox, markerBoxes, overlaps, settleFrames } from './screens2dHelpers'

// Saltglass S120: in a 2D location the pledge card keeps clear of Depart (now
// by sitting dead centre above it, S132), the
// conversation view draws no Speak target for the dialogue box to cover,
// Escape under the tribute decision keeps the scene, and on the map no marker
// sits under the completed-step list or the objective banner.

/** Clear space the pledge card keeps from the Depart circle. */
const MIN_DEPART_GAP_PX = 24
/** Brightness spread along a ring's edge: a drawn ring makes a step, plain backdrop none. */
const RING_STEP = 60
/** Pixels sampled across the ring edge, either side of it. */
const RING_SPAN_PX = 4

/**
 * Start a trip only once the 2D host has left the conversation. If a dialogue
 * closes and a trip starts within one frame, modeSignals sends travel_start
 * first (ignored mid-conversation), and the host stays on the map for the
 * whole trip. Seen under load; reported in the S120 PR, not fixed here.
 */
async function awaitConversationClosed(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__DUNE__?.mode !== 'conversation')
}

/** Brightest minus darkest channel sum across the vertical edge of a ring at (x, y). */
async function ringStep(page: Page, x: number, y: number): Promise<number> {
  return page.evaluate(({ x, y, span }) => {
    const canvas = document.querySelector<HTMLCanvasElement>('#scene-container canvas')
    const data = canvas?.getContext('2d')?.getImageData(x - span, y, span * 2, 1).data
    if (!data) throw new Error('2D canvas has no pixels')
    const sums: number[] = []
    for (let i = 0; i < data.length; i += 4) sums.push(data[i] + data[i + 1] + data[i + 2])
    return Math.max(...sums) - Math.min(...sums)
  }, { x: Math.round(x), y: Math.round(y), span: RING_SPAN_PX })
}

test('?view=2d: no Speak target behind the dialogue box', async ({ page }) => {
  await page.goto('/?view=2d&debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await awaitConversationClosed(page)
  await chooseReply(page, /The Morrow/)
  await advanceUntilArrived(page, 'morrow')
  await page.waitForFunction(() => window.__DUNE__?.mode === 'location')
  await settleFrames(page)

  const hagg = INITIAL_VILLAGES.find(v => v.id === 'morrow')
  const talk = hagg && hotspotsFor(hagg.kind, true).find(s => s.id === TALK_SPOT)
  if (!talk) throw new Error('no talk hotspot at The Morrow')
  const box = await canvasBox(page)
  const p = hotspotToCanvas(talk, box.width, box.height)
  const edge = { x: p.x + HOTSPOT_RADIUS_PX, y: p.y }
  // The ring is drawn in the location scene: the check can see it.
  expect(await ringStep(page, edge.x, edge.y)).toBeGreaterThan(RING_STEP)

  await page.locator('#scene-container canvas').click({ position: p })
  await page.waitForFunction(() => window.__DUNE__?.mode === 'conversation')
  await settleFrames(page)
  expect(await ringStep(page, edge.x, edge.y)).toBeLessThan(RING_STEP)
})

test('?view=2d: the pledge card keeps clear of Depart; Escape under the tribute keeps the scene; the map clears the step list', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/?view=2d&debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await awaitConversationClosed(page)
  await chooseReply(page, /The Morrow/)
  await advanceUntilArrived(page, 'morrow')
  await awaitConversationClosed(page)
  await page.getByRole('button', { name: /^The Tern's Keel/ }).dispatchEvent('click')
  await advanceUntilArrived(page, 'terns_keel')
  await chooseReply(page, /fair exchange/i)
  await chooseReply(page, /Agreed/i)

  // The pledge card, found by its "Not yet" button, against the Depart circle.
  await expect.poll(() => page.evaluate(() => window.__DUNE__?.mode)).toBe('location')
  const cardBottom = () => page.getByRole('button', { name: DEFER_LABEL, exact: true })
    .evaluate(b => b.closest('[data-center-frame]')?.getBoundingClientRect().bottom ?? Infinity)
  const wreck = INITIAL_VILLAGES.find(v => v.id === 'terns_keel')
  const leave = wreck && hotspotsFor(wreck.kind, true).find(s => s.id === LEAVE_SPOT)
  if (!leave) throw new Error('no Depart hotspot')
  const box = await canvasBox(page)
  const depart = hotspotToCanvas(leave, box.width, box.height)
  await expect.poll(async () => box.y + depart.y - HOTSPOT_RADIUS_PX - await cardBottom())
    .toBeGreaterThanOrEqual(MIN_DEPART_GAP_PX)

  await clickButton(page, 'Pledge the clan', false)
  await clickButton(page, 'Pledge')
  await clickButton(page, "Tern's Keel Pan", false)
  await clickButton(page, 'Issue order')

  // Day 12: the tribute decision opens over the location; Escape leaves it there.
  await page.evaluate(t => window.__DUNE__?.setTime?.(t), 12 * 60 + 1)
  await expect(page.getByRole('button', { name: 'Settle' })).toBeVisible()
  await page.keyboard.press('Escape')
  await settleFrames(page)
  expect(await page.evaluate(() => window.__DUNE__?.mode)).toBe('location')

  // Settle and close the debrief, so every opening step is in the list.
  await clickButton(page, 'Pay in full (', false)
  await clickButton(page, 'Settle')
  await chooseReply(page, /Go on/i)
  await chooseReply(page, /Understood/i)
  await expect(page.getByText(POST_OPENING_PLACEHOLDER)).toBeVisible()
  await page.waitForFunction(() => window.__DUNE__?.mode === 'location')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => window.__DUNE__?.mode !== 'location')

  // Every marker sits below the completed-step list and the banner.
  const topRects = await page.evaluate(placeholder => [...document.querySelectorAll('div')]
    .filter(d => d.children.length === 0 && (d.textContent?.startsWith('✓ ') || d.textContent === placeholder))
    .map(d => { const r = d.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height } }),
  POST_OPENING_PLACEHOLDER)
  expect(topRects.length).toBeGreaterThan(5)
    for (const rect of topRects) for (const marker of markerBoxes(box)) expect(overlaps(rect, marker)).toBe(false)
})
