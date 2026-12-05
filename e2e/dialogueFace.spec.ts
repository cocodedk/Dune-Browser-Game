import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { chooseReply, enterGameFromTitle } from './helpers'
import { FACE_GRID_PX, FACE_SCALE, FACE_TILE_COLOUR, FACE_TILE_PAD_PX } from '../src/data/faces/faceConstants'
import { cssRgb } from './faceTile'

// Saltglass SF3: in a real dialogue, Lord Aurel's hand-drawn face sits on a
// lighter tile, so its dark outline no longer melts into the dark panel. The
// conversation is confirmed through the game's own WebMCP tool, as in
// webmcp.spec.ts (installed Chrome, WebMCP on); the screenshot of the panel
// is the one committed as docs/PRD/saltglass/faces-dialogue-aurel.png.

const SPEAKER = 'Lord Aurel Orrin'
const PORTRAIT_LABEL = SPEAKER.toUpperCase()
/** The opening's second speaker: no hand-drawn face yet, so no tile. */
const UNTILED_LABEL = 'CASTELLAN BRANNOCK'
const FACE_PX = FACE_GRID_PX * FACE_SCALE

test.use({ channel: 'chrome', launchOptions: { args: ['--enable-features=WebMCP'] } })

/** Calls one tool through executeTool, once getTools() lists it, and parses its JSON answer. */
async function callTool(page: Page, name: string): Promise<Record<string, unknown>> {
  type Registry = { getTools(): Promise<{ name: string }[]>; executeTool(tool: unknown, input: unknown): Promise<string> }
  await expect.poll(() => page.evaluate(async toolName => {
    const registry = (document as unknown as { modelContext?: Registry }).modelContext
    return registry ? (await registry.getTools()).some(t => t.name === toolName) : false
  }, name), `not proved: getTools() does not list ${name}`).toBe(true)
  return page.evaluate(async toolName => {
    const registry = (document as unknown as { modelContext: Registry }).modelContext
    const tool = (await registry.getTools()).find(t => t.name === toolName)
    return JSON.parse(await registry.executeTool(tool, {}))
  }, name)
}

test("Lord Aurel's face sits on a lighter tile in his dialogue", async ({ page }, testInfo) => {
  await page.goto('/?view=2d')
  await enterGameFromTitle(page)
  const talk = await callTool(page, 'conversation_options')
  expect(talk.available).toBe(true)
  expect(talk.speaker).toBe(SPEAKER)

  // The face canvas, not the initials frame: it has the face's own size and the tile around it.
  const portrait = page.getByRole('img', { name: PORTRAIT_LABEL })
  await expect(portrait).toBeVisible()
  const look = await portrait.evaluate(el => {
    const style = getComputedStyle(el)
    const canvas = el as HTMLCanvasElement
    return { width: canvas.width, background: style.backgroundColor, padding: style.paddingTop, box: el.getBoundingClientRect().width }
  })
  expect(look).toEqual({
    width: FACE_PX, background: cssRgb(FACE_TILE_COLOUR), padding: `${FACE_TILE_PAD_PX}px`, box: FACE_PX + 2 * FACE_TILE_PAD_PX,
  })

  const panel = portrait.locator('xpath=../..')
  const shot = await panel.screenshot({ path: testInfo.outputPath('faces-dialogue-aurel.png') })
  expect(shot.byteLength).toBeGreaterThan(0)

  // The slot keeps its footprint for a speaker without a face, so the panel does not shift.
  const rowHeight = (label: string) => page.getByRole('img', { name: label })
    .evaluate(el => el.parentElement!.getBoundingClientRect().height)
  const tiledRow = await rowHeight(PORTRAIT_LABEL)
  await chooseReply(page, /understand the numbers first/i)
  await chooseReply(page, /hear him out/i)
  await expect(page.getByRole('img', { name: UNTILED_LABEL })).toBeVisible()
  expect(await rowHeight(UNTILED_LABEL)).toBe(tiledRow)
})
