import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { completeOpeningBriefing, enterGameFromTitle } from './helpers'
import { INITIAL_VILLAGES } from '../src/data/villages'
import { INITIAL_GLASS_FIELDS } from '../src/data/glassFields'
import { FIRST_DEADLINE_DAY } from '../src/game-engine/tithe/tithe'
import { positionToCanvas } from '../src/ui/map2d/positionToCanvas'
import { stormRadiusPx } from '../src/ui/map2d/asciiStorm'
import { UNKNOWN_PLACE_HINT } from '../src/ui/map2d/mapLabels'
import { DASH, HERE, STORM_HINT, fieldHint } from '../src/ui/map2d/mapHints'

// Saltglass S136 + S147: the pointer over any mark on the 2D map shows one
// line naming it; over an undiscovered place, what to do about it.

/** A seed whose quiet opening brings a storm before the first tithe (webmcp.spec.ts). */
const STORM_SEED = 1
/** Game seconds in a day: TimeSystem.ts's DAY_SECONDS, copied as that module pulls in JSON the spec cannot import. */
const DAY_SECONDS = 60
/** Long enough for a frame to draw the day's storms; most days have none, so it stays short. */
const FRAME_WAIT_MS = 300
/** Points tried inside a storm patch, as fractions of its radius, until one is clear of other marks. */
const STORM_PROBES = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]

async function mapCanvas(page: Page) {
  const canvas = page.locator('#scene-container canvas')
  const box = await canvas.boundingBox()
  if (!box) throw new Error('2D map canvas has no layout box')
  return { canvas, box }
}

test('hovering a place names it, or says how to find it while unknown', async ({ page }) => {
  await page.goto('/?view=2d')
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)

  const { canvas, box } = await mapCanvas(page)
  const at = (id: string) => positionToCanvas(INITIAL_VILLAGES.find(v => v.id === id)!.position, box.width, box.height)
  const unknown = INITIAL_VILLAGES.find(v => !v.discovered)!
  const hint = page.getByRole('tooltip')

  await canvas.hover({ position: at(unknown.id) })
  await expect(hint).toHaveText(UNKNOWN_PLACE_HINT)

  await canvas.hover({ position: at('port_lumen') })
  const home = INITIAL_VILLAGES.find(v => v.id === 'port_lumen')!
  await expect(hint).toHaveText(new RegExp(`^${home.name}${DASH}.+${HERE}$`))
})

test('hovering a glass field and a Grey storm shows their lines', async ({ page }) => {
  await page.goto(`/?view=2d&debug=1&seed=${STORM_SEED}`)
  await enterGameFromTitle(page)
  await completeOpeningBriefing(page)
  await page.waitForFunction(() => window.__DUNE__?.mode === 'strategic')
  await page.evaluate(() => window.__DUNE__?.pauseForParity?.())

  const { canvas, box } = await mapCanvas(page)
  const hint = page.getByRole('tooltip')
  const field = INITIAL_GLASS_FIELDS.find(f => f.discovered)!
  await canvas.hover({ position: positionToCanvas(field.position, box.width, box.height) })
  await expect(hint).toHaveText(fieldHint(field.id, false))

  type Drawn = { id: string; x: number; y: number }
  const stormsDrawn = () => page.evaluate(() =>
    ((window.__DUNE__?.inspect?.() ?? []) as Drawn[]).filter(item => item.id.startsWith('storm_')))
  let storms: Drawn[] = []
  for (let day = 1; storms.length === 0 && day < FIRST_DEADLINE_DAY - 1; day++) {
    await page.evaluate(seconds => window.__DUNE__?.advanceTo?.(seconds), day * DAY_SECONDS)
    await expect.poll(async () => (storms = await stormsDrawn()).length, { timeout: FRAME_WAIT_MS }).toBeGreaterThan(0).catch(() => {})
  }
  expect(storms.length, 'no storm before the first tithe').toBeGreaterThan(0)

  const storm = storms[0]
  const radius = stormRadiusPx(box.width)
  const lines: (string | null)[] = []
  for (const [dx, dy] of STORM_PROBES) {
    // A storm entering from the west edge may be centred off the canvas.
    await canvas.hover({ position: { x: Math.max(1, storm.x + dx * radius), y: storm.y + dy * radius } })
    await page.waitForTimeout(50)
    lines.push(await hint.count() ? await hint.textContent() : null)
    if (lines.at(-1) === STORM_HINT) break
  }
  expect(lines).toContain(STORM_HINT)
  await page.screenshot({ path: 'test-results/s147-storm-hover.png' })
})
