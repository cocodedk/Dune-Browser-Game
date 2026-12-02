// src/ui/Map2DContainer.tsx
// The plain 2D map shown for ?view=2d: one canvas, one marker per village at
// its engine position. A click picks the nearest marker and goes through the
// same dispatchPick as the 3D scene. No game loop runs here yet.

import { useEffect, useRef } from 'react'
import { useGameStore } from './store'
import { dispatchPick } from '../runtime/pickDispatch'
import { FACTION_CSS_COLORS } from '../scene/factionColors'
import { COMMAND_COLUMN_WIDTH, palette } from './theme'
import { positionToCanvas } from './map2d/positionToCanvas'
import type { Village } from '../types'

/** Marker radius in canvas pixels. */
export const MARKER_RADIUS_PX = 7
/** A click this close to a marker's centre picks it. */
export const PICK_RADIUS_PX = 18

const SAND_COLOR = '#c9a56a'
/** Undiscovered places show a marker but not who holds them, as on the 3D map. */
const UNDISCOVERED_COLOR = '#8a7a5c'

function draw(canvas: HTMLCanvasElement, villages: Village[]): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = SAND_COLOR
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  for (const village of villages) {
    const p = positionToCanvas(village.position, canvas.width, canvas.height)
    ctx.beginPath()
    ctx.arc(p.x, p.y, MARKER_RADIUS_PX, 0, Math.PI * 2)
    ctx.fillStyle = village.discovered ? FACTION_CSS_COLORS[village.owner] : UNDISCOVERED_COLOR
    ctx.fill()
    ctx.strokeStyle = palette.ink
    ctx.stroke()
  }
}

/** The village whose marker is nearest (x, y) within PICK_RADIUS_PX, if any. */
function pickNearest(canvas: HTMLCanvasElement, villages: Village[], x: number, y: number): string | null {
  let best: string | null = null
  let bestDistance = PICK_RADIUS_PX
  for (const village of villages) {
    const p = positionToCanvas(village.position, canvas.width, canvas.height)
    const distance = Math.hypot(p.x - x, p.y - y)
    if (distance <= bestDistance) {
      best = village.id
      bestDistance = distance
    }
  }
  return best
}

export default function Map2DContainer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const villages = useGameStore(s => s.world.villages)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    function resize(): void {
      if (!canvas) return
      canvas.width = canvas.clientWidth
      canvas.height = canvas.clientHeight
      draw(canvas, villages)
    }
    function onPointerDown(event: PointerEvent): void {
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const id = pickNearest(canvas, villages, event.clientX - rect.left, event.clientY - rect.top)
      if (id) dispatchPick(id)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    canvas.addEventListener('pointerdown', onPointerDown)
    return () => {
      observer.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
    }
  }, [villages])

  return (
    <div id="scene-container" style={styles.container}>
      <canvas ref={canvasRef} style={styles.canvas} />
    </div>
  )
}

const styles = {
  // Stops at the command column, so no marker sits under it.
  container: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    marginRight: COMMAND_COLUMN_WIDTH,
    overflow: 'hidden' as const,
  },
  canvas: {
    display: 'block' as const,
    width: '100%',
    height: '100%',
  },
}
