// src/ui/parallax/ParallaxScene.tsx
// A canvas that draws layers of repeated sprites drifting left by depth,
// far layers first. Sprites go through drawSprite, so placeholders show
// until the parallax art exists.

import { useEffect, useRef } from 'react'
import { drawSprite } from '../sprites/drawSprite'
import type { SpriteId } from '../sprites/spriteIds'
import { LAYER_SPAN_PX, layerOffset } from './layerOffset'

const MS_PER_SECOND = 1000
/** Sprite radius on the nearest layer; farther layers shrink with depth. */
const NEAR_SPRITE_RADIUS_PX = 48

export interface ParallaxLayer {
  sprite: SpriteId
  /** 0 is the horizon (still), 1 the nearest layer (fastest). */
  depth: number
  /** Height of the layer's sprites, as a fraction of the canvas height. */
  y: number
}

function drawLayer(ctx: CanvasRenderingContext2D, layer: ParallaxLayer, seconds: number): void {
  const { width, height } = ctx.canvas
  const offset = layerOffset(layer.depth, seconds)
  const radius = NEAR_SPRITE_RADIUS_PX * layer.depth
  const y = layer.y * height
  // One extra tile on each side, so no gap opens at either edge.
  for (let x = -offset - LAYER_SPAN_PX; x < width + LAYER_SPAN_PX; x += LAYER_SPAN_PX) {
    drawSprite(ctx, layer.sprite, x, y, radius)
  }
}

export default function ParallaxScene({ layers }: { layers: readonly ParallaxLayer[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const byDepth = [...layers].sort((a, b) => a.depth - b.depth)
    let start: number | null = null
    let frame = 0

    function draw(now: number): void {
      if (!canvas || !ctx) return
      start ??= now
      if (canvas.width !== canvas.clientWidth) canvas.width = canvas.clientWidth
      if (canvas.height !== canvas.clientHeight) canvas.height = canvas.clientHeight
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const seconds = (now - start) / MS_PER_SECOND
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
