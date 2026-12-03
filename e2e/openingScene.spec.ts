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

/** The parallax canvas after the clock runs on: its pixels as a data URL, and whether any is drawn. */
async function canvasAfter(page: Page, ms: number): Promise<{ url: string; drawn: boolean }> {
  await page.clock.runFor(ms)
  return page.locator('canvas').evaluate((c: HTMLCanvasElement) => {
    const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
    return { url: c.toDataURL(), drawn: data.some((v, i) => i % 4 === 3 && v > 0) }
  })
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
    // Let the sprite atlas load (or fail) first, so a sprite swap is not read as drift.
    await page.waitForLoadState('networkidle')

    const before = await canvasAfter(page, DRIFT_SAMPLE_MS)
    const after = await canvasAfter(page, DRIFT_SAMPLE_MS)
    expect(before.drawn).toBe(true)
    if (reducedMotion === 'reduce') expect(after.url).toBe(before.url)
    else expect(after.url).not.toBe(before.url)
    await expect(page.getByText(OPENING_CAPTIONS[0])).toBeVisible()
  })
}
