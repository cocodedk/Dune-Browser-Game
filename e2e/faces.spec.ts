import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { FACES } from '../src/data/faces'

// Saltglass SF2: the dev-only faces contact sheet (portraits.html) shows
// every hand-drawn face at 1x, at 2x and as a silhouette, and declares two
// WebMCP tools. Like webmcp.spec.ts, it runs the installed Chrome with
// WebMCP on; a tool getTools() does not list is not proved. The screenshot
// is taken at twice the pixel density, so the faces show at 2x and 4x.

const TOOLS = ['describe', 'listFaces']
const VIEWS_PER_FACE = 3
const PIXEL_DENSITY = 2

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
  const shot = await page.locator('#sheet').screenshot({ path: testInfo.outputPath('faces-contact-sheet.png') })
  expect(shot.byteLength).toBeGreaterThan(0)
})
