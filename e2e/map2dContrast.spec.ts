import { test, expect } from '@playwright/test'
import { completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { settleFrames } from './screens2dHelpers'

// Saltglass S128: the objective banner's title stays readable over the light
// sand of the 2D map, because the banner carries its own dark backing.

/** WCAG 2.2 AA: normal-size text needs at least this contrast ratio. */
const MIN_CONTRAST = 4.5
/** The lightest sand the banner could sit over: white, the worst case. */
const LIGHTEST_SAND: [number, number, number] = [255, 255, 255]

test('?view=2d: the objective title has at least 4.5:1 contrast against its backing', async ({ page }) => {
  await page.goto('/?view=2d&debug=1')
  await enterGameFromTitle(page)
  // Past the briefing the scene is the light sand map.
  await completeOpeningBriefing(page)
  await settleFrames(page)
  const title = page.getByTestId('objective-title')
  await expect(title).toBeVisible()
  const ratio = await title.evaluate((el, sand) => {
    const rgba = (css: string) => (css.match(/[\d.]+/g) ?? []).map(Number)
    // Composite the banner's own backgrounds over the sand, from its fixed
    // layer down to the title: the canvas is not an ancestor, so the walk
    // must stop at the layer instead of reaching the page's dark root.
    const chain: Element[] = []
    for (let n: Element | null = el; n; n = n.parentElement) {
      chain.unshift(n)
      if (getComputedStyle(n).position === 'fixed') break
    }
    let bg = [...sand]
    for (const n of chain) {
      const [r, g, b, a = 1] = rgba(getComputedStyle(n).backgroundColor)
      bg = [r, g, b].map((c, i) => c * a + bg[i] * (1 - a))
    }
    const lum = (c: number[]) => {
      const [r, g, b] = c.map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const fg = rgba(getComputedStyle(el).color).slice(0, 3)
    const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }, LIGHTEST_SAND)
  expect(ratio).toBeGreaterThanOrEqual(MIN_CONTRAST)
})
