// src/ui/parallax/layerOffset.ts
// How far a parallax layer has drifted at a moment: nearer layers drift
// faster, and the offset wraps every tile so the layer repeats seamlessly.

/** Drift speed of the nearest layer (depth 1), in pixels per second. */
export const NEAR_LAYER_SPEED_PX_PER_S = 40

/** Horizontal distance between repeats of a layer's sprite, in pixels. */
export const LAYER_SPAN_PX = 160

/**
 * Leftward drift of a layer, in pixels, within [0, LAYER_SPAN_PX).
 * `depth` runs from 0 (the horizon, still) to 1 (nearest, fastest);
 * `seconds` is the time since the scene started.
 */
export function layerOffset(depth: number, seconds: number): number {
  const travelled = NEAR_LAYER_SPEED_PX_PER_S * depth * seconds
  return ((travelled % LAYER_SPAN_PX) + LAYER_SPAN_PX) % LAYER_SPAN_PX
}
