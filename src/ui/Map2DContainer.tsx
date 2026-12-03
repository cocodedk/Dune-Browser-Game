// src/ui/Map2DContainer.tsx
// The game's view, plain 2D: one canvas. This shell wires the
// canvas, its resize observer and pointer, and two modules: useGameLifecycle
// runs the game, modeView draws and picks for the current scene mode.

import { useEffect, useRef, useState } from 'react'
import { useGameStore } from './store'
import { EventBus } from '../EventBus'
import { INITIAL_MODE_2D } from './map2d/modeState'
import { COMMAND_COLUMN_WIDTH } from './theme'
import type { EngineSignal } from '../scene/SceneModes'
import { registerWebMcpTools } from './webmcp/registerTools'
import type { SceneModeId } from '../types'
import { useGameLifecycle } from './map2d/useGameLifecycle'
import { hoverHint, paint, pick } from './map2d/modeView'
import { palette } from './theme'

/** The hover line sits this far right of and below the pointer. */
const HINT_OFFSET_PX = 14

/** On the right half of the map the hover line opens leftward, so the column beside the map never clips it. */
const FLIP_LEFT = 'translateX(-100%)'

interface Hint { text: string; x: number; y: number; flip: boolean }

export default function Map2DContainer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  // The scene mode and its step, shared with the pointer and redraw handlers.
  const modeRef = useRef<SceneModeId>(INITIAL_MODE_2D.current)
  const applyRef = useRef<(signal: EngineSignal) => void>(() => {})
  const [hint, setHint] = useState<Hint | null>(null)

  // WebMCP tools; first, so they hear the lifecycle's first scene:mode.
  // Depart reads applyRef when called, as the lifecycle fills it after this.
  useEffect(() => registerWebMcpTools(signal => applyRef.current(signal)), [])
  useGameLifecycle(canvasRef, modeRef, applyRef)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // The engine mutates villages in place, so redraw on every store change
    // rather than on a selected value that may keep the same reference.
    function redraw(): void {
      if (!canvas) return
      paint(canvas, useGameStore.getState().world, modeRef.current)
    }
    function resize(): void {
      if (!canvas) return
      canvas.width = canvas.clientWidth
      canvas.height = canvas.clientHeight
      redraw()
    }
    function onPointerDown(event: PointerEvent): void {
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const { world } = useGameStore.getState()
      pick(canvas, world, modeRef.current, event.clientX - rect.left, event.clientY - rect.top, applyRef.current)
    }

    function onPointerMove(event: PointerEvent): void {
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      const text = hoverHint(canvas, useGameStore.getState().world, modeRef.current, x, y)
      setHint(text ? { text, x, y, flip: x > rect.width / 2 } : null)
    }
    // A scene change under a still pointer (a trip, a dialogue) clears the line too.
    function onPointerLeave(): void {
      setHint(null)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerleave', onPointerLeave)
    EventBus.on('scene:mode', onPointerLeave)
    const unsubscribe = useGameStore.subscribe(redraw)
    return () => {
      unsubscribe()
      observer.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerleave', onPointerLeave)
      EventBus.off('scene:mode', onPointerLeave)
    }
  }, [])

  return (
    <div id="scene-container" style={styles.container}>
      <canvas ref={canvasRef} style={styles.canvas} />
      {hint && (
        <div
          role="tooltip"
          style={{
            ...styles.hint,
            left: hint.flip ? hint.x - HINT_OFFSET_PX : hint.x + HINT_OFFSET_PX,
            top: hint.y + HINT_OFFSET_PX,
            transform: hint.flip ? FLIP_LEFT : undefined,
          }}
        >
          {hint.text}
        </div>
      )}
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
    position: 'relative' as const,
  },
  // Never takes the pointer, so it cannot block a click on the place under it.
  hint: {
    position: 'absolute' as const,
    pointerEvents: 'none' as const,
    padding: '4px 8px',
    background: palette.panel,
    color: palette.text,
    border: `1px solid ${palette.line}`,
    fontSize: 13,
    whiteSpace: 'nowrap' as const,
  },
  canvas: {
    display: 'block' as const,
    width: '100%',
    height: '100%',
  },
}
