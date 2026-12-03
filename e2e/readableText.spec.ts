import { test, expect, type Locator } from '@playwright/test'
import { completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { settleFrames } from './screens2dHelpers'
import { MIN_BODY_TEXT_PX } from '../src/ui/theme'

// Saltglass S135: four texts the playtest could not read are now at least
// body size, upright, and 4.5:1 against what is really behind them.

/** WCAG 2.2 AA: normal-size text needs at least this contrast ratio. */
const MIN_CONTRAST = 4.5
/** The lightest sand an overlay could sit over: white, the worst case. */
const LIGHTEST_SAND: [number, number, number] = [255, 255, 255]

interface Reading { fontSize: number; fontStyle: string; ratio: number }

/**
 * Size, style and contrast of one text. Layers are composited from its first
 * positioned ancestor down over white sand; each layer's opacity fades its
 * own background and everything inside it towards what lies beneath it.
 */
async function read(text: Locator): Promise<Reading> {
  return text.evaluate((el, sand) => {
    const rgba = (css: string) => (css.match(/[\d.]+/g) ?? []).map(Number)
    const chain: Element[] = []
    for (let n: Element | null = el; n; n = n.parentElement) {
      chain.unshift(n)
      const pos = getComputedStyle(n).position
      if (pos === 'fixed' || pos === 'absolute') break
    }
    const mix = (top: number[], under: number[], a: number) => top.map((c, i) => c * a + under[i] * (1 - a))
    // What layer i shows on screen, over the colour beneath it: its backing and its text.
    const layer = (i: number, under: number[]): { bg: number[]; fg: number[] } => {
      const style = getComputedStyle(chain[i])
      const [r, g, b, a = 1] = rgba(style.backgroundColor)
      const own = mix([r, g, b], under, a)
      const inner = i === chain.length - 1 ? { bg: own, fg: rgba(style.color).slice(0, 3) } : layer(i + 1, own)
      const o = Number(style.opacity)
      return { bg: mix(inner.bg, under, o), fg: mix(inner.fg, under, o) }
    }
    const { bg, fg } = layer(0, [...sand])
    const lum = (c: number[]) => {
      const [r, g, b] = c.map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const style = getComputedStyle(el)
    const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x)
    return { fontSize: parseFloat(style.fontSize), fontStyle: style.fontStyle, ratio: (hi + 0.05) / (lo + 0.05) }
  }, LIGHTEST_SAND)
}

function expectReadable(r: Reading): void {
  expect(r.fontSize).toBeGreaterThanOrEqual(MIN_BODY_TEXT_PX)
  expect(r.fontStyle).toBe('normal')
  expect(r.ratio).toBeGreaterThanOrEqual(MIN_CONTRAST)
}

test('?view=2d: difficulty copy, destination note, step checklist and hint are readable', async ({ page }) => {
  await page.goto('/?view=2d&debug=1')
  await page.getByRole('button', { name: 'New Campaign' }).click()
  expectReadable(await read(page.getByTestId('difficulty-sentence').first()))
  await page.getByRole('button', { name: 'Back' }).click()

  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await settleFrames(page)
  const note = page.getByTestId('destination-note').filter({ hasText: /Too far to walk/ }).first()
  await expect(note).toBeVisible()
  expectReadable(await read(note))
  const step = page.getByTestId('step-checklist').locator('div').first()
  await expect(step).toBeVisible()
  expectReadable(await read(step))
  expectReadable(await read(page.getByTestId('view-hint')))
})
