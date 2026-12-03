import { test, expect } from '@playwright/test'
import { projectUrl } from './helpers'
import { OPENING_CAPTIONS, OPENING_SKIP_LABEL } from '../src/ui/opening/openingCopy'

// Saltglass S94: New Campaign plays the parallax opening before act 1, the
// game is not mounted while it plays, and Skip enters the game.
test('the opening shows after Start Campaign and Skip enters the game', async ({ page }) => {
  await page.goto(projectUrl('/'))
  await page.getByRole('button', { name: 'New Campaign' }).click()
  await page.getByRole('button', { name: 'Start Campaign' }).click()

  await expect(page.getByText(OPENING_CAPTIONS[0])).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(1) // the parallax canvas only
  await expect(page.locator('#scene-container canvas')).toHaveCount(0)

  await page.getByRole('button', { name: OPENING_SKIP_LABEL, exact: true }).click()

  await expect(page.locator('#scene-container canvas')).toBeAttached()
  await expect(page.getByText(OPENING_CAPTIONS[0])).toHaveCount(0)
})
