// src/ui/sprites/drawSprite.ts
// The one call the 2D map and scenes draw a game object through. It draws
// the atlas frame when public/assets/sprites has one, else the placeholder.

import { atlasFrame, ensureAtlas } from './atlas'
import { PLACEHOLDERS } from './placeholders'
import type { SpriteId } from './spriteIds'

/** Animation is not wired yet, so every sprite shows its first frame. */
const FIRST_FRAME = 0

/**
 * Draw sprite `id` centred on (x, y), fitting a circle of radius `size`.
 * `colour` tints the placeholder only; atlas art carries its own colours.
 */
export function drawSprite(
  ctx: CanvasRenderingContext2D, id: SpriteId, x: number, y: number, size: number, colour?: string,
): void {
  ensureAtlas()
  const art = atlasFrame(id, FIRST_FRAME)
  ctx.save()
  if (art) {
    const { image, frame } = art
    ctx.drawImage(image, frame.x, frame.y, frame.w, frame.h, x - size, y - size, size * 2, size * 2)
  } else {
    PLACEHOLDERS[id](ctx, x, y, size, colour)
  }
  ctx.restore()
}
