import { test, expect } from '@playwright/test'
import { chooseReply, completeOpeningBriefing, enterGameFromTitle, advanceUntilArrived } from './helpers'

// Saltglass S118: the 2D readiness fixes. The Load button says when there
// is nothing to load; the "Travel here" tag covers no other destination
// row. Its third check, the decision card leaving Depart clickable, now
// lives in centerFrame.spec.ts (S169), which walks the same path.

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
  await advanceUntilArrived(page, 'morrow')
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
