import { test, expect, type Page } from '@playwright/test'
import { advanceUntilArrived, chooseReply, clickButton, completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { hotspotsFor, LEAVE_SPOT, PLEDGE_SPOT, TALK_SPOT } from '../src/scene/location/locationDefs'
import { hotspotToCanvas } from '../src/ui/scene2d/hotspotHit'
import { INITIAL_VILLAGES } from '../src/data/villages'
import { pledgeConfirmCopy } from '../src/ui/confirmCopy'
import { CENTER_FRAME_MAX_WIDTH_PX, CENTER_FRAME_MIN_WIDTH_PX } from '../src/ui/CenterFrame'
import { COMMAND_COLUMN_WIDTH } from '../src/ui/theme'
import { CENTRE_TOLERANCE_PX, canvasBox, settleFrames } from './screens2dHelpers'

// Saltglass S132: every text box the player reads sits dead centre in one
// shared frame (src/ui/CenterFrame.tsx): the dialogue panel, both decision
// cards, the confirm step and the tithe decision. With no box open, Depart
// and Speak stay clickable.

/** A window narrow enough that a full-width box would reach the command column. */
const NARROW_VIEWPORT = { width: 1100, height: 720 }

const CLAN_NAME = "The Tern's Keel"

/** Every centred box on screen: its centre's offset from the viewport centre, and its width. */
async function frames(page: Page): Promise<{ dx: number; dy: number; width: number }[]> {
  return page.evaluate(() => [...document.querySelectorAll('[data-center-frame]')].map(f => {
    const r = f.getBoundingClientRect()
    return {
      dx: r.x + r.width / 2 - window.innerWidth / 2,
      dy: r.y + r.height / 2 - window.innerHeight / 2,
      width: r.width,
    }
  }))
}

/** Assert at least `count` boxes are open and every one is dead centre at the shared width. */
async function expectCentred(page: Page, count: number): Promise<void> {
  await settleFrames(page)
  const open = await frames(page)
  expect(open).toHaveLength(count)
  for (const f of open) {
    expect(Math.abs(f.dx)).toBeLessThanOrEqual(CENTRE_TOLERANCE_PX)
    expect(Math.abs(f.dy)).toBeLessThanOrEqual(CENTRE_TOLERANCE_PX)
    expect(f.width).toBe(CENTER_FRAME_MAX_WIDTH_PX)
  }
}

/** Where a hotspot of the village the player stands at sits on the page. */
async function spotAt(page: Page, villageId: string, spotId: string): Promise<{ x: number; y: number }> {
  const village = INITIAL_VILLAGES.find(v => v.id === villageId)
  const spot = village && hotspotsFor(village.kind, true).find(s => s.id === spotId)
  if (!spot) throw new Error(`no ${spotId} spot at ${villageId}`)
  const box = await canvasBox(page)
  const p = hotspotToCanvas(spot, box.width, box.height)
  return { x: box.x + p.x, y: box.y + p.y }
}

/** The tag of the element under a hotspot of the village the player stands at. */
async function tagAt(page: Page, villageId: string, spotId: string): Promise<string | undefined> {
  const at = await spotAt(page, villageId, spotId)
  return page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, at)
}

/** Click a hotspot of the village the player stands at. */
async function clickSpot(page: Page, villageId: string, spotId: string): Promise<void> {
  const at = await spotAt(page, villageId, spotId)
  await page.mouse.click(at.x, at.y)
}

/** Click the scene's Pledge spot at The Tern's Keel (scenePledge.spec.ts). */
async function clickPledgeSpot(page: Page): Promise<void> {
  const spot = hotspotsFor('wreck', true, { pledge: true, gift: true }).find(s => s.id === PLEDGE_SPOT)
  if (!spot) throw new Error('no pledge spot')
  const box = await canvasBox(page)
  const p = hotspotToCanvas(spot, box.width, box.height)
  await page.mouse.click(box.x + p.x, box.y + p.y)
}

test('every text box sits dead centre; Depart and Speak stay clickable with none open', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await expectCentred(page, 1) // the opening briefing
  // On a narrow window the box shrinks and still stops short of the column.
  const wide = page.viewportSize()
  await page.setViewportSize(NARROW_VIEWPORT)
  const narrow = await page.locator('[data-center-frame]').evaluate(f => f.getBoundingClientRect().toJSON())
  expect(narrow.right).toBeLessThan(NARROW_VIEWPORT.width - COMMAND_COLUMN_WIDTH)
  expect(narrow.width).toBeGreaterThanOrEqual(CENTER_FRAME_MIN_WIDTH_PX)
  if (wide) await page.setViewportSize(wide)
  await completeOpeningBriefing(page)
  await page.waitForFunction(() => window.__DUNE__?.mode !== 'conversation')
  await chooseReply(page, /The Morrow/)
  await advanceUntilArrived(page, 'morrow')
  await page.waitForFunction(() => window.__DUNE__?.mode === 'location')
  await expectCentred(page, 0)
  expect(await tagAt(page, 'morrow', TALK_SPOT)).toBe('CANVAS')
  expect(await tagAt(page, 'morrow', LEAVE_SPOT)).toBe('CANVAS')
  // A click on Depart really leaves the place (S118, moved from readiness2d).
  await clickSpot(page, 'morrow', LEAVE_SPOT)
  await page.waitForFunction(() => window.__DUNE__?.mode !== 'location')

  await page.getByRole('button', { name: /^The Tern's Keel/ }).dispatchEvent('click')
  await advanceUntilArrived(page, 'terns_keel')
  await expectCentred(page, 1) // Harrow's conversation
  await chooseReply(page, /fair exchange/i)
  await chooseReply(page, /Agreed/i)
  await expect(page.getByRole('button', { name: 'Not yet' })).toBeVisible()
  await expectCentred(page, 1) // the pledge card
  expect(await tagAt(page, 'terns_keel', LEAVE_SPOT)).toBe('CANVAS')

  // S146: the scene's Pledge spot opens its confirm; the card hides, not goes.
  await clickPledgeSpot(page)
  const confirmTitle = page.locator('[data-center-frame]').getByText(pledgeConfirmCopy(CLAN_NAME).title, { exact: true })
  await expect(confirmTitle).toBeVisible()
  await expectCentred(page, 1) // the confirm only
  await expect(page.getByRole('button', { name: 'Not yet' })).toHaveCount(0)
  await clickButton(page, 'Cancel')
  await expect(page.getByRole('button', { name: 'Not yet' })).toBeVisible()
  await expectCentred(page, 1) // the pledge card is back

  await clickButton(page, "Pledge The Tern's Keel")
  await expectCentred(page, 1) // the confirm step; the card hides under it
  await clickButton(page, 'Pledge')
  await expect(page.getByRole('button', { name: 'Send them to work' })).toBeVisible()
  await expectCentred(page, 1) // the first-harvest card
  await clickButton(page, 'Send them to work')
  await clickButton(page, 'Issue order')

  await page.evaluate(t => window.__DUNE__?.setTime?.(t), 12 * 60 + 1)
  await expect(page.getByRole('button', { name: 'Settle' })).toBeVisible()
  await expectCentred(page, 1) // the tithe decision
})
