// src/ui/map2d/drawMap.ts
// Draws the 2D map: a salt-flat backdrop, a time-of-day tint, Grey storms as
// ASCII patches, one marker per place coloured by owner, and the names of
// discovered places.
// The backdrop is drawn once, at a fixed size, to an offscreen canvas and
// scaled onto the map each frame, so a window resize never redraws it.

import { FACTION_CSS_COLORS } from '../../scene/factionColors'
import { paletteForTime, type Rgb } from '../../scene/atmosphere'
import { DAY_SECONDS } from '../../game-engine/TimeSystem'
import { positionToCanvas } from './positionToCanvas'
import { mapLabel } from './mapLabels'
import { LABEL_FILL, LABEL_HALO, MARKER_RADIUS_PX, SALT_WHITE } from './mapStyle'
import { drawSprite } from '../sprites/drawSprite'
import { SPRITE_FOR_KIND } from '../sprites/spriteIds'
import type { Village, WorldState } from '../../types'
import type { Storm } from '../../game-engine/grey/storms'
import { drawFieldsAndCrews, drawRoutes } from './drawWorld'
import { seededRandom } from './seededRandom'
import { STORM_BLANK, STORM_FONT_FAMILY, stormCellPx, stormCells, stormPatches, stormSeed, type StormPatch } from './asciiStorm'

// World bible palette: bleached salt white (mapStyle.ts), rust, deep teal dusk, amber.
const RUST = '#9c4a2c'
const TEAL_DUSK = '#1f4d55'
const AMBER = '#d99a3e'

/** Undiscovered places show a marker but not who holds them, as on the 3D map. */
const UNDISCOVERED_COLOR = '#8a7a5c'

const DUNE_BAND_COUNT = 9
const DUNE_BAND_ALPHA = 0.14
const DUNE_WAVE_AMPLITUDE = 0.04
const DUNE_WAVE_TURNS = 3
const DUNE_WAVE_STEP_PX = 8
const GRAIN_PER_PIXEL = 0.02
const GRAIN_ALPHA = 0.08
const GRAIN_SIZE_PX = 1
/** Fixed seed, so the backdrop looks the same every time it is drawn. */
const GRAIN_SEED = 1013
/** How strongly the hour's light colour shades the map (0 none, 1 full). */
const TINT_ALPHA = 0.35
const CHANNEL_MAX = 255
/** Half the grain specks are teal, half rust. */
const TEAL_GRAIN_SHARE = 0.5

/** The offscreen backdrop's fixed size, scaled to fit any canvas. */
const BACKDROP_WIDTH = 1600
const BACKDROP_HEIGHT = 1000

const LABEL_FONT = '600 13px system-ui, sans-serif'
const LABEL_GAP_PX = 4
const LABEL_OUTLINE_PX = 4

/** Grey storm characters: the world bible's grey salt, mostly opaque. */
const STORM_INK = '#5b6366'
const STORM_ALPHA = 0.85

let backdrop: HTMLCanvasElement | null = null
/** The storm patches the last frame drew, for the debug handle's inspect. */
let drawnStorms: readonly StormPatch[] = []

/** The storm patches the last drawMap call drew, in canvas pixels. */
export function lastDrawnStorms(): readonly StormPatch[] {
  return drawnStorms
}

function waveY(band: number, x: number, width: number, height: number): number {
  const phase = (x / width) * Math.PI * 2 * DUNE_WAVE_TURNS + band
  return (band * height) / DUNE_BAND_COUNT + Math.sin(phase) * height * DUNE_WAVE_AMPLITUDE
}

/** Soft dune bands: each fills the strip between its wave and the next, so none overlap. */
function drawDuneBands(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.globalAlpha = DUNE_BAND_ALPHA
  for (let band = 0; band < DUNE_BAND_COUNT; band++) {
    if (band % 2 === 1) continue
    ctx.fillStyle = band % 4 === 0 ? AMBER : RUST
    ctx.beginPath()
    for (let x = 0; x <= width; x += DUNE_WAVE_STEP_PX) ctx.lineTo(x, waveY(band, x, width, height))
    for (let x = width; x >= 0; x -= DUNE_WAVE_STEP_PX) ctx.lineTo(x, waveY(band + 1, x, width, height))
    ctx.closePath()
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function drawGrain(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const random = seededRandom(GRAIN_SEED)
  const count = Math.round(width * height * GRAIN_PER_PIXEL)
  ctx.globalAlpha = GRAIN_ALPHA
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = random() < TEAL_GRAIN_SHARE ? TEAL_DUSK : RUST
    ctx.fillRect(random() * width, random() * height, GRAIN_SIZE_PX, GRAIN_SIZE_PX)
  }
  ctx.globalAlpha = 1
}

/** The salt-flat backdrop, drawn on first use and reused after that. */
function getBackdrop(): HTMLCanvasElement {
  if (backdrop) return backdrop
  const width = BACKDROP_WIDTH
  const height = BACKDROP_HEIGHT
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = SALT_WHITE
    ctx.fillRect(0, 0, width, height)
    drawDuneBands(ctx, width, height)
    drawGrain(ctx, width, height)
  }
  backdrop = canvas
  return canvas
}

function cssColor(rgb: Rgb): string {
  const [r, g, b] = rgb.map(channel => Math.round(channel * CHANNEL_MAX))
  return `rgb(${r}, ${g}, ${b})`
}

/** Shade the whole map by the hour's sunlight: warm by day, blue by night. */
function drawTint(ctx: CanvasRenderingContext2D, width: number, height: number, time: number): void {
  ctx.globalCompositeOperation = 'multiply'
  ctx.globalAlpha = TINT_ALPHA
  ctx.fillStyle = cssColor(paletteForTime(time, DAY_SECONDS).sun)
  ctx.fillRect(0, 0, width, height)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}

function drawMarker(ctx: CanvasRenderingContext2D, village: Village, x: number, y: number): void {
  if (village.discovered) {
    drawSprite(ctx, SPRITE_FOR_KIND[village.kind], x, y, MARKER_RADIUS_PX, FACTION_CSS_COLORS[village.owner])
  } else {
    drawSprite(ctx, 'unknown', x, y, MARKER_RADIUS_PX, UNDISCOVERED_COLOR)
  }
}

function drawLabel(ctx: CanvasRenderingContext2D, label: string, x: number, y: number): void {
  ctx.font = LABEL_FONT
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.lineJoin = 'round'
  ctx.lineWidth = LABEL_OUTLINE_PX
  ctx.strokeStyle = LABEL_HALO
  ctx.strokeText(label, x, y)
  ctx.fillStyle = LABEL_FILL
  ctx.fillText(label, x, y)
}

/** Each storm as a patch of seeded ASCII characters centred on its position, shaded by the tint after. */
function drawStorms(ctx: CanvasRenderingContext2D, storms: readonly Storm[], width: number, height: number, time: number): void {
  const cellPx = stormCellPx(width)
  ctx.font = `bold ${cellPx}px ${STORM_FONT_FAMILY}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = STORM_INK
  ctx.globalAlpha = STORM_ALPHA
  drawnStorms = stormPatches(storms, width, height)
  for (const patch of drawnStorms) {
    const rows = stormCells(stormSeed(patch.id, time))
    const half = rows.length / 2
    rows.forEach((row, r) => [...row].forEach((glyph, c) => {
      if (glyph === STORM_BLANK) return
      ctx.fillText(glyph, patch.x + (c + 0.5 - half) * cellPx, patch.y + (r + 0.5 - half) * cellPx)
    }))
  }
  ctx.globalAlpha = 1
}

/**
 * Draw the whole 2D map for the world's engine time. Storms and routes go
 * under the markers and labels, so place names stay readable.
 */
export function drawMap(canvas: HTMLCanvasElement, world: WorldState): void {
  const { villages, storms, time } = world
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = canvas
  if (width === 0 || height === 0) return
  ctx.drawImage(getBackdrop(), 0, 0, width, height)
  drawStorms(ctx, storms, width, height, time)
  drawTint(ctx, width, height, time)
  drawRoutes(ctx, world, width, height)
  for (const village of villages) {
    const p = positionToCanvas(village.position, width, height)
    drawMarker(ctx, village, p.x, p.y)
    const label = mapLabel(village)
    if (label) drawLabel(ctx, label, p.x, p.y + MARKER_RADIUS_PX + LABEL_GAP_PX)
  }
  drawFieldsAndCrews(ctx, world, width, height)
}
