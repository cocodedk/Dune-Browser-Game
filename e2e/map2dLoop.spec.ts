import { test, expect } from '@playwright/test'
import { completeOpeningBriefing, enterGameFromTitle } from './helpers'

// Saltglass S08: under ?view=2d the game runs — the scene mode follows the
// opening dialogue and world time advances once it ends. `?debug=1`
// attaches __DUNE__ on a preview build.

test('?view=2d advances world time and reports a scene mode', async ({ page }) => {
  await page.goto('/?view=2d&debug=1')
  await enterGameFromTitle(page)
  await expect(page.locator('#scene-container > canvas')).toBeVisible()

  // The briefing opens on its own and the mode follows it.
  await page.waitForFunction(() => window.__DUNE__?.mode === 'conversation')
  await completeOpeningBriefing(page)
  await page.waitForFunction(() => window.__DUNE__?.mode === 'strategic')

  const first = await page.evaluate(() => window.__DUNE__?.worldTime ?? 0)
  await page.waitForFunction(t => (window.__DUNE__?.worldTime ?? 0) > t, first)
})
