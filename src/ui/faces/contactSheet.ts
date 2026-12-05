// src/ui/faces/contactSheet.ts
// Entry module of the dev-only contact sheet (portraits.html): every
// hand-drawn face side by side at 1x, at 2x (on the dialogue panel's tile)
// and as a black silhouette, so the owner can judge the style before more
// faces are drawn. It declares
// two WebMCP tools, describe and listFaces, so an agent can read the sheet.

import { FACES, type FaceGrid } from '../../data/faces'
import { TRANSPARENT } from '../../data/faces/palette'
import { FACE_GRID_PX, FACE_SCALE, FACE_TILE_COLOUR, FACE_TILE_PAD_PX } from '../../data/faces/faceConstants'
import { INITIAL_CHARACTERS } from '../../data/characters'
import { palette as theme, space } from '../theme'
import type { ToolDef } from '../webmcp/registerTools'
import { drawFace } from './drawFace'

/** The views each face is shown in, left to right. */
const SHEET_VIEWS = ['1x', '2x', 'silhouette'] as const
type SheetView = (typeof SHEET_VIEWS)[number]

const SHEET_TOOL_NAMES = { describe: 'describe', listFaces: 'listFaces' } as const

const SHEET_PAGE = 'faces contact sheet'
const NATIVE_SCALE = 1
const SILHOUETTE_COLOUR = '#000000'
/** Paints only where the face already has pixels. */
const KEEP_SHAPE = 'source-in'
const NO_INPUT = { type: 'object', properties: {} }
const READ_ONLY = { readOnlyHint: true }

interface SheetDescribeAnswer {
  page: string
  faces: number
  views: SheetView[]
  tools: string[]
}

interface SheetFacesAnswer {
  faces: { id: string; name: string; colours: number }[]
}

interface ModelContext {
  registerTool(tool: ToolDef, options: { signal: AbortSignal }): Promise<void>
}

function nameOf(id: string): string {
  return INITIAL_CHARACTERS.find(c => c.id === id)?.name ?? id
}

function coloursIn(face: FaceGrid): number {
  return new Set([...face.rows.join('')].filter(key => key !== TRANSPARENT)).size
}

function viewCanvas(face: FaceGrid, view: SheetView, label: string): HTMLCanvasElement {
  const scale = view === '1x' ? NATIVE_SCALE : FACE_SCALE
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = FACE_GRID_PX * scale
  canvas.style.imageRendering = 'pixelated'
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', `${label}, ${view}`)
  if (view === '2x') {
    Object.assign(canvas.style, { background: FACE_TILE_COLOUR, padding: `${FACE_TILE_PAD_PX}px` })
  }
  const ctx = canvas.getContext('2d')
  drawFace(ctx, face, scale)
  if (ctx && view === 'silhouette') {
    ctx.globalCompositeOperation = KEEP_SHAPE
    ctx.fillStyle = SILHOUETTE_COLOUR
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  return canvas
}

function faceCard(id: string, face: FaceGrid): HTMLElement {
  const card = document.createElement('figure')
  Object.assign(card.style, {
    display: 'flex', flexDirection: 'column', gap: `${space.sm}px`,
    padding: `${space.md}px`, background: theme.panelRaised, border: `1px solid ${theme.line}`,
  })
  const row = document.createElement('div')
  Object.assign(row.style, { display: 'flex', alignItems: 'flex-end', gap: `${space.md}px` })
  for (const view of SHEET_VIEWS) row.append(viewCanvas(face, view, nameOf(id)))
  const caption = document.createElement('figcaption')
  caption.textContent = `${nameOf(id)} (${id}), ${coloursIn(face)} colours`
  card.append(row, caption)
  return card
}

function describeSheet(): SheetDescribeAnswer {
  return {
    page: SHEET_PAGE,
    faces: Object.keys(FACES).length,
    views: [...SHEET_VIEWS],
    tools: Object.values(SHEET_TOOL_NAMES),
  }
}

function listFaces(): SheetFacesAnswer {
  return { faces: Object.entries(FACES).map(([id, face]) => ({ id, name: nameOf(id), colours: coloursIn(face) })) }
}

/** Declares the sheet's tools; silent where the page has no document.modelContext. */
function registerSheetTools(): void {
  const registry = (document as { modelContext?: ModelContext }).modelContext
  if (!registry) return
  const { signal } = new AbortController()
  const defs: ToolDef[] = [
    {
      name: SHEET_TOOL_NAMES.describe,
      description: 'Says what the contact sheet shows: its name, how many faces, the views each face is drawn in, and the tool names.',
      inputSchema: NO_INPUT, annotations: READ_ONLY, execute: async () => describeSheet(),
    },
    {
      name: SHEET_TOOL_NAMES.listFaces,
      description: 'Lists every face on the sheet with its character id, its name and how many palette colours it uses.',
      inputSchema: NO_INPUT, annotations: READ_ONLY, execute: async () => listFaces(),
    },
  ]
  for (const def of defs) {
    // One refusal must not stop the other, and must never reach the page.
    try {
      registry.registerTool(def, { signal }).catch(() => {})
    } catch {
      // ignored: see above
    }
  }
}

const sheet = document.getElementById('sheet')
if (sheet) {
  Object.assign(sheet.style, { display: 'flex', flexWrap: 'wrap', gap: `${space.lg}px` })
  for (const [id, face] of Object.entries(FACES)) sheet.append(faceCard(id, face))
}
registerSheetTools()
