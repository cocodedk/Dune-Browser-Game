import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { FACES } from '../src/data/faces'
import { FACE_GRID_PX, FACE_SCALE, FACE_TILE_COLOUR } from '../src/data/faces/faceConstants'
import { cssRgb } from './faceTile'

// Saltglass SF2: the dev-only faces contact sheet (portraits.html) shows
// every hand-drawn face at 1x, at 2x (on the panel tile, SF3) and as a silhouette, and declares two
// WebMCP tools. Like webmcp.spec.ts, it runs the installed Chrome with
// WebMCP on; a tool getTools() does not list is not proved. The screenshot
// is taken at twice the pixel density, so the faces show at 2x and 4x.

const TOOLS = ['describe', 'listFaces']
const VIEWS_PER_FACE = 3
const PIXEL_DENSITY = 2
/** RGBA of a silhouette pixel. */
const OPAQUE_BLACK = [0, 0, 0, 255]

test.use({
  channel: 'chrome',
  launchOptions: { args: ['--enable-features=WebMCP'] },
  deviceScaleFactor: PIXEL_DENSITY,
})

async function listedTools(page: Page): Promise<string[]> {
  let names: string[] = []
  await expect.poll(async () => {
    names = await page.evaluate(async () => {
      const registry = (document as unknown as { modelContext?: { getTools(): Promise<{ name: string }[]> } }).modelContext
      return registry ? (await registry.getTools()).map(t => t.name) : []
    })
    return TOOLS.every(n => names.includes(n))
  }).toBe(true).catch(() => {})
  return names
}

async function callTool(page: Page, name: string): Promise<Record<string, unknown>> {
  return page.evaluate(async toolName => {
    type Registry = {
      getTools(): Promise<{ name: string }[]>
      executeTool(tool: unknown, input: unknown): Promise<string>
    }
    const registry = (document as unknown as { modelContext: Registry }).modelContext
    const tool = (await registry.getTools()).find(t => t.name === toolName)
    return JSON.parse(await registry.executeTool(tool, {}))
  }, name)
}

test('the faces contact sheet lists its WebMCP tools and shows every face', async ({ page }, testInfo) => {
  await page.goto('/portraits.html')
  const listed = await listedTools(page)
  const notProved = TOOLS.filter(n => !listed.includes(n))
  expect(notProved, `not proved (not listed by getTools): ${notProved.join(', ')}`).toEqual([])

  const ids = Object.keys(FACES)
  const described = await callTool(page, 'describe')
  expect(described.faces).toBe(ids.length)
  expect(described.views).toEqual(['1x', '2x', 'silhouette'])
  expect([...(described.tools as string[])].sort()).toEqual(TOOLS)

  const listedFaces = (await callTool(page, 'listFaces')).faces as { id: string; name: string; colours: number }[]
  expect(listedFaces.map(f => f.id)).toEqual(ids)
  for (const face of listedFaces) expect(face.colours).toBeGreaterThan(0)

  await expect(page.locator('canvas')).toHaveCount(ids.length * VIEWS_PER_FACE)
  // Each card: the 1x and 2x canvases at their sizes, and the silhouette black where the 2x is not.
  const cards = await page.locator('figure').evaluateAll(figures => figures.map(figure => {
    const [one, two, shadow] = [...figure.querySelectorAll('canvas')]
    const middle = (c: HTMLCanvasElement) => [...c.getContext('2d')!.getImageData(c.width / 2, c.height / 2, 1, 1).data]
    return {
      label: one.getAttribute('aria-label'), sizes: [one.width, two.width, shadow.width],
      face: middle(two), shadow: middle(shadow), tile: getComputedStyle(two).backgroundColor,
    }
  }))
  expect(cards.map(c => c.label)).toEqual(listedFaces.map(f => `${f.name}, 1x`))
  for (const card of cards) {
    expect(card.sizes).toEqual([FACE_GRID_PX, FACE_GRID_PX * FACE_SCALE, FACE_GRID_PX * FACE_SCALE])
    expect(card.shadow).toEqual(OPAQUE_BLACK)
    expect(card.face).not.toEqual(OPAQUE_BLACK)
    expect(card.tile).toBe(cssRgb(FACE_TILE_COLOUR))
  }
  const shot = await page.locator('#sheet').screenshot({ path: testInfo.outputPath('faces-contact-sheet.png') })
  expect(shot.byteLength).toBeGreaterThan(0)
})
