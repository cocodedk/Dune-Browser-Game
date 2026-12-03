// src/ui/sprites/drawSprite.ts
// The one call the 2D map and scenes draw a game object through. Today it
// always draws the procedural placeholder; PNG art can take over here later.

import { PLACEHOLDERS } from './placeholders'
import type { SpriteId } from './spriteIds'

/** Draw sprite `id` centred on (x, y), fitting a circle of radius `size`. */
export function drawSprite(
  ctx: CanvasRenderingContext2D, id: SpriteId, x: number, y: number, size: number, colour?: string,
): void {
  ctx.save()
  PLACEHOLDERS[id](ctx, x, y, size, colour)
  ctx.restore()
}
