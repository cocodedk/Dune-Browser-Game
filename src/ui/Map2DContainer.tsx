// src/ui/Map2DContainer.tsx
// The plain 2D view, the default (?view=3d opens the old 3D one): one canvas. This shell wires the
// canvas, its resize observer and pointer, and two modules: useGameLifecycle
// runs the game, modeView draws and picks for the current scene mode.

import { useEffect, useRef } from 'react'
import { useGameStore } from './store'
import { INITIAL_MODE_2D } from './map2d/modeState'
import { COMMAND_COLUMN_WIDTH } from './theme'
import type { EngineSignal } from '../game-render/core/SceneModes'
import { registerWebMcpTools } from './webmcp/registerTools'
import type { SceneModeId } from '../types'
import { useGameLifecycle } from './map2d/useGameLifecycle'
import { paint, pick } from './map2d/modeView'

export default function Map2DContainer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  // The scene mode and its step, shared with the pointer and redraw handlers.
  const modeRef = useRef<SceneModeId>(INITIAL_MODE_2D.current)
  const applyRef = useRef<(signal: EngineSignal) => void>(() => {})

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

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    canvas.addEventListener('pointerdown', onPointerDown)
    const unsubscribe = useGameStore.subscribe(redraw)
    return () => {
      unsubscribe()
      observer.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
    }
  }, [])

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
