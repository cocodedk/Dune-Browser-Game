// src/ui/map2d/drawMap.ts
// Draws the 2D map: a salt-flat backdrop, a time-of-day tint, one marker per
// place coloured by owner, and the names of discovered places.
// The backdrop is drawn once, at a fixed size, to an offscreen canvas and
// scaled onto the map each frame, so a window resize never redraws it.

import { FACTION_CSS_COLORS } from '../../scene/factionColors'
import { paletteForTime, type Rgb } from '../../scene/atmosphere'
import { DAY_SECONDS } from '../../game-engine/TimeSystem'
import { palette } from '../theme'
import { positionToCanvas } from './positionToCanvas'
import { mapLabel } from './mapLabels'
import { drawSprite } from '../sprites/drawSprite'
import { SPRITE_FOR_KIND } from '../sprites/spriteIds'
import type { Village } from '../../types'

/** Marker radius in canvas pixels. */
export const MARKER_RADIUS_PX = 7

// World bible palette: bleached salt white, rust, deep teal dusk, amber.
const SALT_WHITE = '#ece6d8'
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
// Numerical Recipes LCG constants, modulus 2^32.
const LCG_MULTIPLIER = 1664525
const LCG_INCREMENT = 1013904223
const LCG_MODULUS = 4294967296
/** Half the grain specks are teal, half rust. */
const TEAL_GRAIN_SHARE = 0.5

/** The offscreen backdrop's fixed size, scaled to fit any canvas. */
const BACKDROP_WIDTH = 1600
const BACKDROP_HEIGHT = 1000

const LABEL_FONT = '600 13px system-ui, sans-serif'
const LABEL_GAP_PX = 4
const LABEL_OUTLINE_PX = 3

let backdrop: HTMLCanvasElement | null = null

/** A small deterministic random source (linear congruential), 0..1. */
function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * LCG_MULTIPLIER + LCG_INCREMENT) % LCG_MODULUS
    return state / LCG_MODULUS
  }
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
  ctx.strokeStyle = palette.ink
  ctx.strokeText(label, x, y)
  ctx.fillStyle = SALT_WHITE
  ctx.fillText(label, x, y)
}

/** Draw the whole 2D map for engine time `time` (game-seconds). */
export function drawMap(canvas: HTMLCanvasElement, villages: Village[], time: number): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = canvas
  if (width === 0 || height === 0) return
  ctx.drawImage(getBackdrop(), 0, 0, width, height)
  drawTint(ctx, width, height, time)
  for (const village of villages) {
    const p = positionToCanvas(village.position, width, height)
    drawMarker(ctx, village, p.x, p.y)
    const label = mapLabel(village)
    if (label) drawLabel(ctx, label, p.x, p.y + MARKER_RADIUS_PX + LABEL_GAP_PX)
  }
}
