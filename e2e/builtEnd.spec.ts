import { test, expect } from '@playwright/test'
import { completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { BUILT_END_BANNER, BUILT_END_BUTTON, BUILT_END_TITLE } from '../src/ui/builtEndCopy'
import { CENTRE_TOLERANCE_PX, settleFrames } from './screens2dHelpers'

// Saltglass SEND: the built game ends at the end of act 2. With act 2's
// goals met, the day runner's act check sets the built-end flag instead of
// starting act 3; one centred card says so, and the banner keeps a line
// saying this is the end of what is built. Keep playing closes the card.

test('at the act-2 goals the game says it has ended so far, and play goes on', async ({ page }) => {
  await page.goto('/?debug=1')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await page.waitForFunction(() => window.__DUNE__?.mode !== 'conversation')

  await page.evaluate(() => window.__DUNE__?.meetActTwoGoals?.())

  const card = page.getByTestId('built-end-card')
  await expect(card.getByText(BUILT_END_TITLE)).toBeVisible()
  await expect(card).toContainText('Acts 3 and 4 are still being made.')
  await settleFrames(page)
  const offset = await page.locator('[data-center-frame]').evaluate(f => {
    const r = f.getBoundingClientRect()
    return { dx: r.x + r.width / 2 - window.innerWidth / 2, dy: r.y + r.height / 2 - window.innerHeight / 2 }
  })
  expect(Math.abs(offset.dx)).toBeLessThanOrEqual(CENTRE_TOLERANCE_PX)
  expect(Math.abs(offset.dy)).toBeLessThanOrEqual(CENTRE_TOLERANCE_PX)
  await expect(page.getByTestId('objective-title')).toHaveText(BUILT_END_BANNER)

  await card.getByRole('button', { name: BUILT_END_BUTTON }).click()
  await expect(card).toHaveCount(0)
  await expect(page.getByTestId('objective-title')).toHaveText(BUILT_END_BANNER)
})
