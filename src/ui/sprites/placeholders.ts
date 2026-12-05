// src/ui/sprites/placeholders.ts
// One small canvas-shape drawer per sprite id, in the bible palette. Each
// draws centred on (x, y) and fits inside a circle of radius `size`.
// drawSprite saves and restores the context around a drawer, so a drawer
// may set styles freely.

import { palette } from '../theme'
import type { SpriteId } from './spriteIds'
import { drawPixelIcon } from './pixelIcon'
import { DEPART_ICON, GIFT_ICON, PLEDGE_ICON, SPEAK_ICON } from './spotIconGrids'

/** Draws one sprite centred on (x, y); `colour` replaces its main fill. */
export type SpriteDrawer = (
  ctx: CanvasRenderingContext2D, x: number, y: number, size: number, colour?: string,
) => void

const OUTLINE_PX = 1
const PLAYER_OUTLINE_PX = 2
const HOTSPOT_RING_PX = 2
const FRAME_RING_PX = 3
const STORM_RING_PX = 2
/** The hotspot disc: the ink colour at 60% opacity, so the scene shows through. */
const HOTSPOT_FILL = 'rgba(13, 9, 6, 0.6)'
const FULL_TURN = Math.PI * 2
/** Storm rings, outermost first, as shares of the sprite size. */
const STORM_RINGS = [1, 0.66, 0.33]
const STORM_RING_SWEEP = Math.PI * 1.5
/** Pan-town huts: [x offset, y offset] as shares of the size, and a hut's half-width share. */
const HUTS: Array<[number, number]> = [[-0.4, 0.3], [0.4, 0.3], [0, -0.35]]
const HUT_HALF_SHARE = 0.3
/** Wreck hull: half its length, half its height, and how far its ends slant (shares of the size). */
const HULL_HALF_LENGTH = 0.9
const HULL_HALF_HEIGHT = 0.4
const HULL_SLANT = 0.5
/** City tower heights (shares of the tallest), left to right. */
const TOWERS = [0.6, 1, 0.75]
/** The city's half-width and half-height, as a share of the size. */
const CITY_HALF = 0.6

function outline(ctx: CanvasRenderingContext2D, width = OUTLINE_PX): void {
  ctx.lineWidth = width
  ctx.strokeStyle = palette.ink
  ctx.stroke()
}

/** An old ship's hull, keel up, half sunk in the salt. */
const wreck: SpriteDrawer = (ctx, x, y, size, colour = palette.rustRed) => {
  ctx.beginPath()
  const length = size * HULL_HALF_LENGTH
  const height = size * HULL_HALF_HEIGHT
  const slant = size * HULL_SLANT
  ctx.moveTo(x - length, y + height)
  ctx.lineTo(x - length + slant, y - height)
  ctx.lineTo(x + length, y - height)
  ctx.lineTo(x + length - slant, y + height)
  ctx.closePath()
  ctx.fillStyle = colour
  ctx.fill()
  outline(ctx)
}

/** A cluster of three square huts. */
const pantown: SpriteDrawer = (ctx, x, y, size, colour = palette.saltWhite) => {
  const half = size * HUT_HALF_SHARE
  ctx.fillStyle = colour
  for (const [dx, dy] of HUTS) {
    ctx.beginPath()
    ctx.rect(x + dx * size - half, y + dy * size - half, half * 2, half * 2)
    ctx.fill()
    outline(ctx)
  }
}

/** Three towers of different heights on one base line. */
const city: SpriteDrawer = (ctx, x, y, size, colour = palette.tealDusk) => {
  const half = size * CITY_HALF
  const width = (half * 2) / TOWERS.length
  ctx.beginPath()
  TOWERS.forEach((height, i) => {
    const rise = height * half * 2
    ctx.rect(x - half + i * width, y + half - rise, width, rise)
  })
  ctx.fillStyle = colour
  ctx.fill()
  outline(ctx)
}

/** A sand skiff seen from above: a long diamond. */
const skiff: SpriteDrawer = (ctx, x, y, size, colour = palette.amberGlass) => {
  ctx.beginPath()
  ctx.moveTo(x, y - size)
  ctx.lineTo(x + size / 2, y)
  ctx.lineTo(x, y + size)
  ctx.lineTo(x - size / 2, y)
  ctx.closePath()
  ctx.fillStyle = colour
  ctx.fill()
  outline(ctx)
}

/** A place not yet discovered: a plain dot, so its shape gives nothing away. */
const unknown: SpriteDrawer = (ctx, x, y, size, colour = palette.textFaint) => {
  ctx.beginPath()
  ctx.arc(x, y, size, 0, FULL_TURN)
  ctx.fillStyle = colour
  ctx.fill()
  outline(ctx)
}

/** The player: an amber dot with a heavy ink ring. */
const player: SpriteDrawer = (ctx, x, y, size, colour = palette.amberGlass) => {
  ctx.beginPath()
  ctx.arc(x, y, size, 0, FULL_TURN)
  ctx.fillStyle = colour
  ctx.fill()
  outline(ctx, PLAYER_OUTLINE_PX)
}

/** A salt storm: three open rings, a rough spiral. */
const storm: SpriteDrawer = (ctx, x, y, size, colour = palette.tealDusk) => {
  ctx.lineWidth = STORM_RING_PX
  ctx.strokeStyle = colour
  STORM_RINGS.forEach((share, i) => {
    ctx.beginPath()
    ctx.arc(x, y, size * share, i, i + STORM_RING_SWEEP)
    ctx.stroke()
  })
}

/** A place in a scene the player can click: a dark disc with an amber ring. */
const hotspot: SpriteDrawer = (ctx, x, y, size, colour = palette.amberGlass) => {
  ctx.beginPath()
  ctx.arc(x, y, size, 0, FULL_TURN)
  ctx.fillStyle = HOTSPOT_FILL
  ctx.fill()
  ctx.lineWidth = HOTSPOT_RING_PX
  ctx.strokeStyle = colour
  ctx.stroke()
}

/** A hotspot with its own pixel icon inside the ring (S160). */
function spotIcon(grid: readonly string[]): SpriteDrawer {
  return (ctx, x, y, size, colour) => {
    hotspot(ctx, x, y, size, colour)
    drawPixelIcon(ctx, grid, x, y, size)
  }
}

/** The square frame a speaker's portrait sits in. */
const portraitFrame: SpriteDrawer = (ctx, x, y, size, colour = palette.amberGlass) => {
  ctx.lineWidth = FRAME_RING_PX
  ctx.strokeStyle = colour
  ctx.strokeRect(x - size, y - size, size * 2, size * 2)
}

export const PLACEHOLDERS: Record<SpriteId, SpriteDrawer> = {
  wreck, pantown, city, unknown, skiff, player, storm, hotspot, portraitFrame,
  spotGift: spotIcon(GIFT_ICON),
  spotSpeak: spotIcon(SPEAK_ICON),
  spotDepart: spotIcon(DEPART_ICON),
  spotPledge: spotIcon(PLEDGE_ICON),
}
