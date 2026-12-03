// src/ui/parallax/ParallaxScene.tsx
// A canvas that draws layers of repeated sprites drifting left by depth,
// far layers first. Sprites go through drawSprite, so placeholders show
// until the parallax art exists.

import { useEffect, useRef } from 'react'
import { drawSprite } from '../sprites/drawSprite'
import type { SpriteId } from '../sprites/spriteIds'
import { LAYER_SPAN_PX, layerOffset } from './layerOffset'

const MS_PER_SECOND = 1000
/** Radius of every layer's sprites; depth sets speed only. */
const SPRITE_RADIUS_PX = 48
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export interface ParallaxLayer {
  sprite: SpriteId
  /** 0 is the horizon (still), 1 the nearest layer (fastest). */
  depth: number
  /** Vertical centre of the layer's sprites, as a fraction of the canvas height. */
  y: number
}

function drawLayer(ctx: CanvasRenderingContext2D, layer: ParallaxLayer, seconds: number): void {
  const { width, height } = ctx.canvas
  const offset = layerOffset(layer.depth, seconds)
  const y = layer.y * height
  // One extra repeat past each edge, so a sprite never pops in or out of view.
  for (let x = -offset - LAYER_SPAN_PX; x < width + LAYER_SPAN_PX; x += LAYER_SPAN_PX) {
    drawSprite(ctx, layer.sprite, x, y, SPRITE_RADIUS_PX)
  }
}

/** Pass a stable `layers` array: a new one restarts the drift from zero. */
export default function ParallaxScene({ layers }: { layers: readonly ParallaxLayer[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const byDepth = [...layers].sort((a, b) => a.depth - b.depth)
    let start: number | null = null
    let frame = 0
    // Reduced motion: the layers stay at offset 0 and never drift. Read every
    // frame, so turning the setting on or off mid-opening takes effect.
    const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY)

    function draw(now: number): void {
      if (!canvas || !ctx) return
      start ??= now
      if (canvas.width !== canvas.clientWidth) canvas.width = canvas.clientWidth
      if (canvas.height !== canvas.clientHeight) canvas.height = canvas.clientHeight
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const seconds = reducedMotion.matches ? 0 : (now - start) / MS_PER_SECOND
      for (const layer of byDepth) drawLayer(ctx, layer, seconds)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [layers])

  return <canvas ref={canvasRef} style={styles.canvas} />
}

const styles = {
  canvas: {
    display: 'block' as const,
    width: '100%',
    height: '100%',
  },
}
