// src/ui/map2d/useGameLifecycle.ts
// The game lifecycle: commands, engine loop,
// scene mode signals, the debug handle with the 2D extras (renderInfo,
// inspect), ambient audio and keyboard input. It keeps modeRef and applyRef
// current for the canvas pointer and redraw handlers.

import { useEffect, type MutableRefObject } from 'react'
import { dispatchPick } from '../../runtime/pickDispatch'
import { EventBus } from '../../EventBus'
import { world } from '../../game-engine/GameState'
import { initLoop } from '../../runtime/GameDriver'
import { startFrameLoop } from '../../runtime/frameLoop'
import { INITIAL_MODE_STATE, modeSignals, readModeState } from '../../runtime/modeSignals'
import { wireCommands } from '../../runtime/CommandWiring'
import { attachDebugHandle, detachDebugHandle } from '../../runtime/debug/DebugHandle'
import { wireDebugSources } from '../../runtime/debug/debugSources'
import type { EngineSignal } from '../../scene/SceneModes'
import type { SceneModeId } from '../../types'
import { INITIAL_MODE_2D, stepMode } from './modeState'
import { wireDebugExtras2d } from './debugExtras2d'
import { lastDrawnStorms } from './drawMap'
import { startAmbientAudio } from './ambientAudio'
import { attachInput2D } from './input2d'
import { mapHidden, paint } from './modeView'

export function useGameLifecycle(
  canvasRef: MutableRefObject<HTMLCanvasElement | null>,
  modeRef: MutableRefObject<SceneModeId>,
  applyRef: MutableRefObject<(signal: EngineSignal) => void>,
): void {
  useEffect(() => {
    const unwire = wireCommands()
    const debug = attachDebugHandle(dispatchPick)
    // No map markers or storms are drawn while a location or conversation scene shows.
    const onMap = (): boolean => !mapHidden(world, modeRef.current)
    wireDebugExtras2d(debug, () => canvasRef.current,
      () => (onMap() ? world.villages : []), () => (onMap() ? lastDrawnStorms() : []))
    wireDebugSources(debug)
    initLoop()
    const audio = startAmbientAudio()
    let modeState = INITIAL_MODE_STATE
    let mode = INITIAL_MODE_2D
    function apply(signal: EngineSignal): void {
      const stepped = stepMode(mode, signal)
      if (stepped !== mode) EventBus.emit('scene:mode', { mode: stepped.current })
      mode = stepped
      modeRef.current = mode.current
    }
    applyRef.current = apply
    const detachInput = attachInput2D(apply)
    EventBus.emit('scene:mode', { mode: mode.current })

    // Turns the flips since the last look into mode signals. It runs before and
    // after each tick: a trip started by a click and landed by the next tick
    // flips traveling on and off inside one frame, and the after-tick look alone
    // never saw it, so the player arrived without entering the place.
    function observe(): void {
      const next = readModeState(world)
      for (const signal of modeSignals(modeState, next)) apply(signal)
      modeState = next
    }

    const loop = startFrameLoop(() => {
      // The engine changes villages in place, so repaint every frame.
      if (canvasRef.current) paint(canvasRef.current, world, mode.current)
      audio.update(world.time)
      observe()
      if (debug) {
        debug.frame += 1
        debug.mode = mode.current
        debug.worldTime = world.time
      }
    }, observe)

    return () => {
      loop.stop()
      audio.dispose()
      detachInput()
      unwire()
      detachDebugHandle()
    }
  }, [canvasRef, modeRef, applyRef])
}
