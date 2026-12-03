import { test, expect } from '@playwright/test'
import { chooseReply, completeOpeningBriefing, enterGameFromTitle, advanceUntilArrived } from './helpers'
import { VIEW_3D_PROJECT } from './viewProject'
import { hotspotToCanvas } from '../src/ui/scene2d/hotspotHit'
import { LEAVE_SPOT, hotspotsFor } from '../src/scene/location/locationDefs'

// Saltglass S118: the 2D readiness fixes. The Load button says when there
// is nothing to load; the "Travel here" tag covers no other destination
// row; in a location the decision card leaves the Depart spot clickable.

/** Where the player stands when the pledge card first shows. */
const PLEDGE_SIETCH = 'red_wall_sietch'

test('Load with no save says so in one line', async ({ page }) => {
  await page.goto('/?debug=1')
  await enterGameFromTitle(page) // a new campaign deletes the rolling save
  await page.getByRole('button', { name: 'Load', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('No saved campaign could be loaded.')
})

test('the "Travel here" tag covers no other destination row', async ({ page }) => {
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  // From Port Lumen the starred row is out of range and unmarked (S121).
  await chooseReply(page, /The Morrow/)
  await advanceUntilArrived(page, 'hagg')
  await expect(page.locator('text=Travel here')).toBeVisible()

  const tag = await page.locator('text=Travel here').boundingBox()
  if (!tag) throw new Error('the Travel here tag is not shown')
  const others = await page.locator('[data-coach^="destination-"]').evaluateAll(rows =>
    rows.filter(r => !r.textContent?.includes('★')).map(r => r.getBoundingClientRect().toJSON()))
  expect(others.length).toBeGreaterThan(0)
  for (const row of others) {
    const overlaps = tag.y < row.bottom && tag.y + tag.height > row.top &&
      tag.x < row.right && tag.x + tag.width > row.left
    expect(overlaps, `tag overlaps row at y ${row.top}`).toBe(false)
  }
})

test('the pledge card leaves the Depart spot clickable', async ({ page }) => {
  test.skip(test.info().project.name === VIEW_3D_PROJECT, 'the Depart spot is a 2D canvas target')
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await chooseReply(page, /The Morrow/)
  await advanceUntilArrived(page, 'hagg')
  await page.getByRole('button', { name: /^The Tern's Keel/ }).dispatchEvent('click')
  await advanceUntilArrived(page, PLEDGE_SIETCH)
  await chooseReply(page, /fair exchange/i)
  await chooseReply(page, /Agreed/i)
  await expect(page.getByRole('button', { name: 'Not yet' })).toBeVisible()
  await page.waitForFunction(() => window.__DUNE__?.mode === 'location')
  // Wait two frames so the card has taken its location layout.
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))

  const canvas = page.locator('#scene-container canvas')
  const box = await canvas.boundingBox()
  if (!box) throw new Error('2D canvas has no layout box')
  const depart = hotspotsFor('sietch', true).find(s => s.id === LEAVE_SPOT)
  if (!depart) throw new Error('a sietch has no Depart spot')
  const p = hotspotToCanvas(depart, box.width, box.height)
  const tag = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, { x: box.x + p.x, y: box.y + p.y })
  expect(tag).toBe('CANVAS')
  // And the click really leaves the place.
  await canvas.click({ position: p })
  await page.waitForFunction(() => window.__DUNE__?.mode !== 'location')
})
