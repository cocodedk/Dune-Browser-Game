// src/game-render/core/ModeManager.ts
// Owns scene-mode lifecycle: instantiate, update, dispose. Mode *selection* is
// delegated to the pure reducer in SceneModes.ts — this file only obeys it.
//
// Disposal discipline lives here. Vanilla three leaks geometry, materials and
// textures unless something explicitly frees them; every mode implements
// dispose() and this is the only place that calls it.

import type { Scene, Camera, Ray } from 'three'
import type { SceneModeId, WorldState } from '../../types'
import { EventBus } from '../../EventBus'
import { nextMode } from '../../scene/SceneModes'
import type { EngineSignal } from '../../scene/SceneModes'

export interface SceneMode {
  readonly id: SceneModeId
  readonly scene: Scene
  update(deltaMs: number, world: WorldState): void
  dispose(): void
  /**
   * Optional world-XZ hit test. Modes that have clickable content implement
   * it; the rest inherit "clicks do nothing", which is correct for a cinematic.
   */
  pickAt?(x: number, z: number): string | null
  /**
   * Hit test against a real ray, for modes whose content is not on the y=0
   * plane.
   *
   * The globe is the reason this exists. Intersecting a flat plane and then
   * comparing the result to anchors that live on a sphere is geometrically
   * meaningless: a sietch at 20 degrees of latitude sits 342 units off that
   * plane against a 220-unit match threshold, so it could never be clicked at
   * all. Modes that implement this get it used in preference to pickAt.
   */
  pickRay?(ray: Ray): string | null
  /**
   * Optional camera override. Most modes drive the shared perspective
   * camera; the conversation view needs orthographic framing so the card
   * sits at a fixed on-screen size regardless of the previous mode.
   */
  camera?: Camera
}

export type ModeFactory = () => SceneMode

export class ModeManager {
  private factories: Partial<Record<SceneModeId, ModeFactory>>
  private activeMode: SceneMode | null = null
  private previous: SceneModeId = 'strategic'
  private warned = new Set<SceneModeId>()

  /** The live mode, for callers needing mode-specific behaviour like picking. */
  get active(): SceneMode | null {
    return this.activeMode
  }

  constructor(factories: Partial<Record<SceneModeId, ModeFactory>>) {
    this.factories = factories
  }

  get currentId(): SceneModeId {
    return this.activeMode?.id ?? 'strategic'
  }

  /** The mode entered before this one, for factories that need the approach. */
  get previousId(): SceneModeId {
    return this.previous
  }

  get scene(): Scene | null {
    return this.activeMode?.scene ?? null
  }

  /** Enter the starting mode. Safe to call once; later calls are no-ops. */
  start(id: SceneModeId = 'strategic'): void {
    if (this.activeMode) return
    this.enter(id)
  }

  /** Route an engine signal through the pure reducer and switch if needed. */
  handleSignal(signal: EngineSignal): void {
    const target = nextMode(this.currentId, signal, this.previous)
    if (target === this.currentId) return
    this.enter(target)
  }

  update(deltaMs: number, world: WorldState): void {
    this.activeMode?.update(deltaMs, world)
  }

  dispose(): void {
    this.activeMode?.dispose()
    this.activeMode = null
  }

  private enter(id: SceneModeId): void {
    const factory = this.factories[id]

    // A mode with no registered factory falls back to strategic rather than
    // failing. This is what keeps the cinematic modes (Stages 12-14)
    // independently shippable — the game stays playable without them.
    if (!factory) {
      if (!this.warned.has(id)) {
        this.warned.add(id)
        console.warn(`[ModeManager] no factory for "${id}" — falling back to strategic`)
      }
      if (id !== 'strategic' && this.factories.strategic) {
        this.enter('strategic')
      }
      return
    }

    const outgoing = this.activeMode
    if (outgoing) this.previous = outgoing.id

    this.activeMode = factory()
    outgoing?.dispose()

    EventBus.emit('scene:mode', { mode: this.activeMode.id })
  }
}
