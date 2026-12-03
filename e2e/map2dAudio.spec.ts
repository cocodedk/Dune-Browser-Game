import { test, expect } from '@playwright/test'
import { enterGameFromTitle } from './helpers'

// Saltglass S16: under ?view=2d the 2D host owns an AudioManager, so the
// StatusBar mute toggle round-trips through audio:mute -> audio:changed.

test('?view=2d mute toggle updates the StatusBar', async ({ page }) => {
  await page.goto('/?view=2d')
  await enterGameFromTitle(page)
  const toggle = page.getByRole('button', { name: /^🔊 Sound on$/ })
  await expect(toggle).toBeVisible()
  await toggle.click()
  await expect(page.getByRole('button', { name: /^🔇 Sound off$/ })).toBeVisible()
})
