// src/game-render/core/wireDebugHandle.ts
// The 3D-only extras of window.__DUNE__ (inspect, lights). The handle itself
// and its engine affordances live in src/runtime/debug/; a three.js host
// builds these and passes them to attachDebugHandle.

import type { Camera, Object3D } from 'three'
import { inspectScene } from './inspectScene'
import { inspectLights } from './inspectLights'
import type { DebugExtras } from '../../runtime/debug/DebugHandle'

/** What the 3D extras need to observe, supplied by the render container. */
export interface SceneDebugSources {
  scene: () => Object3D | null
  camera: () => Camera
  size: () => { width: number; height: number }
}

/** Build the scene-inspection extras for the debug handle. */
export function sceneDebugExtras(
  sources: SceneDebugSources,
): Required<Pick<DebugExtras, 'inspect' | 'lights'>> {
  return {
    inspect: () => {
      const scene = sources.scene()
      if (!scene) return []
      const { width, height } = sources.size()
      return inspectScene(scene, sources.camera(), width, height)
    },
    lights: () => inspectLights(sources.scene(), sources.camera()),
  }
}
