import { test, expect, type Page } from '@playwright/test'
import { projectUrl } from './helpers'
import { CAPTION_MS, OPENING_CAPTIONS, OPENING_SKIP_LABEL } from '../src/ui/opening/openingCopy'

/** Less than one caption, so the first caption stays up between samples. */
const DRIFT_SAMPLE_MS = CAPTION_MS / 4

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

test('the opening steps through every caption, then enters the game on its own', async ({ page }) => {
  await page.clock.install()
  await page.goto(projectUrl('/'))
  await page.getByRole('button', { name: 'New Campaign' }).click()
  await page.getByRole('button', { name: 'Start Campaign' }).click()

  for (const caption of OPENING_CAPTIONS) {
    await expect(page.getByText(caption)).toBeVisible()
    await page.clock.runFor(CAPTION_MS)
  }

  await expect(page.locator('#scene-container canvas')).toBeAttached()
})

/** The parallax canvas pixels after the clock runs on, as a data URL. */
async function canvasAfter(page: Page, ms: number): Promise<string> {
  await page.clock.runFor(ms)
  return page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())
}

// Saltglass S126: with reduced motion the layers stay still; captions still show.
for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test(`with reducedMotion '${reducedMotion}' the layers ${reducedMotion === 'reduce' ? 'stay still' : 'drift'}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion })
    await page.clock.install()
    await page.goto(projectUrl('/'))
    await page.getByRole('button', { name: 'New Campaign' }).click()
    await page.getByRole('button', { name: 'Start Campaign' }).click()
    await expect(page.getByText(OPENING_CAPTIONS[0])).toBeVisible()

    const before = await canvasAfter(page, DRIFT_SAMPLE_MS)
    const after = await canvasAfter(page, DRIFT_SAMPLE_MS)
    if (reducedMotion === 'reduce') expect(after).toBe(before)
    else expect(after).not.toBe(before)
    await expect(page.getByText(OPENING_CAPTIONS[0])).toBeVisible()
  })
}
