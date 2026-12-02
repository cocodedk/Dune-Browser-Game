// src/ui/Map2DContainer.tsx
// The plain 2D map shown for ?view=2d: one canvas, one marker per village at
// its engine position, drawn over a salt-flat backdrop by drawMap. A click
// picks the nearest marker and goes through the same dispatchPick as the 3D scene.
// It also runs the game: the engine loop, the scene mode (strategic and surface
// draw as the same map) and __DUNE__.

import { useEffect, useRef } from 'react'
import { useGameStore } from './store'
import { dispatchPick } from '../runtime/pickDispatch'
import { EventBus } from '../EventBus'
import { world } from '../game-engine/GameState'
import { initLoop } from '../runtime/GameDriver'
import { startFrameLoop } from '../runtime/frameLoop'
import { INITIAL_MODE_STATE, modeSignals, readModeState } from '../runtime/modeSignals'
import { wireCommands } from '../runtime/CommandWiring'
import { attachDebugHandle, detachDebugHandle } from '../runtime/debug/DebugHandle'
import { INITIAL_MODE_2D, stepMode } from './map2d/modeState'
import { COMMAND_COLUMN_WIDTH } from './theme'
import { positionToCanvas } from './map2d/positionToCanvas'
import { drawMap } from './map2d/drawMap'
import { wireDebugExtras2d } from './map2d/debugExtras2d'
import { startAmbientAudio } from './map2d/ambientAudio'
import { attachInput2D } from './map2d/input2d'
import type { EngineSignal } from '../game-render/core/SceneModes'
import { drawPlayerMarker } from './map2d/drawPlayerMarker'
import { wireDebugSources } from '../runtime/debug/debugSources'
import { registerWebMcpTools } from './webmcp/registerTools'
import type { Village } from '../types'

/** A click this close to a marker's centre picks it. */
export const PICK_RADIUS_PX = 18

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

  // WebMCP read tools; first, so they hear the lifecycle's first scene:mode.
  useEffect(() => registerWebMcpTools(), [])

  // Game lifecycle, the 2D twin of ThreeContainer's: commands, engine loop,
  // scene mode and the debug handle with the 2D extras (renderInfo, inspect).
  useEffect(() => {
    const unwire = wireCommands()
    const debug = attachDebugHandle(dispatchPick)
    wireDebugExtras2d(debug, () => canvasRef.current, () => world.villages)
    wireDebugSources(debug)
    initLoop()
    const audio = startAmbientAudio()
    let modeState = INITIAL_MODE_STATE
    let mode = INITIAL_MODE_2D
    function apply(signal: EngineSignal): void {
      const stepped = stepMode(mode, signal)
      if (stepped !== mode) EventBus.emit('scene:mode', { mode: stepped.current })
      mode = stepped
    }
    const detachInput = attachInput2D(apply)
    EventBus.emit('scene:mode', { mode: mode.current })

    const loop = startFrameLoop(() => {
      // The engine changes villages in place, so repaint every frame.
      if (canvasRef.current) drawMap(canvasRef.current, world.villages, world.time)
      audio.update(world.time)
      if (canvasRef.current) drawPlayerMarker(canvasRef.current, world)
      const next = readModeState(world)
      for (const signal of modeSignals(modeState, next)) apply(signal)
      modeState = next
      if (debug) {
        debug.frame += 1
        debug.mode = mode.current
        debug.worldTime = world.time
      }
    })

    return () => {
      loop.stop()
      audio.dispose()
      detachInput()
      unwire()
      detachDebugHandle()
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // The engine mutates villages in place, so redraw on every store change
    // rather than on a selected value that may keep the same reference.
    function redraw(): void {
      if (!canvas) return
      const { world } = useGameStore.getState()
      drawMap(canvas, world.villages, world.time)
      drawPlayerMarker(canvas, world)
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
      const { villages } = useGameStore.getState().world
      const id = pickNearest(canvas, villages, event.clientX - rect.left, event.clientY - rect.top)
      if (id) dispatchPick(id)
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