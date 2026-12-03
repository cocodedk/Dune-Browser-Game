// src/ui/sprites/frameLookup.ts
// The atlas frame map and the pure lookup drawSprite uses to pick art.
// The map is the JSON beside the atlas PNG: each sprite id lists its frames,
// each a rectangle in atlas pixels. No DOM here, so unit tests can run it.

/** One frame: a rectangle in the atlas image, in pixels. */
export interface AtlasFrame {
  x: number
  y: number
  w: number
  h: number
}

/** The atlas JSON: frames per sprite id, in animation order. */
export interface FrameMap {
  frames: Record<string, AtlasFrame[] | undefined>
}

function isDrawable(f: AtlasFrame): boolean {
  return [f.x, f.y].every(Number.isFinite) && [f.w, f.h].every(n => Number.isFinite(n) && n > 0)
}

/** The frame for sprite `id` at `index`, or null when the atlas has no drawable one. */
export function frameLookup(map: FrameMap | null, id: string, index: number): AtlasFrame | null {
  if (!map || !Object.prototype.hasOwnProperty.call(map.frames, id)) return null
  const frame = map.frames[id]?.[index]
  return frame && isDrawable(frame) ? frame : null
}
