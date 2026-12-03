// src/runtime/debug/debugHandleTypes.ts
// The shape of window.__DUNE__ — the observation surface for Playwright.
//
// E2E must never assert on pixels: headless WebGL runs through SwiftShader and
// pixel comparison is both slow and flaky. Instead we expose the facts a test
// actually cares about — is it rendering, which mode, how many draw calls —
// and let assertions run against those.
//
// This is the TYPE surface only. DebugHandle.ts attaches and detaches the
// handle; debugSources.ts fills in the engine affordances; the render host
// supplies the 3D-only extras (inspect, lights, renderInfo).

import type { SceneModeId, Difficulty } from '../../types'

/** One object in the live scene, with where it actually lands on screen. */
export interface InspectedObject {
  name: string
  type: string
  visible: boolean
  /** World-space position. */
  world: [number, number, number]
  /** The object's local +Y in world space — its orientation, as a unit vector. */
  up: [number, number, number]
  /** Pixel position in the canvas, or null when behind the camera. */
  screen: [number, number] | null
  /** Approximate on-screen radius in pixels, from the bounding sphere. */
  screenRadius: number | null
}

/** One light in the live scene (game-render/core/inspectLights.ts fills it). */
export interface InspectedLight {
  type: string
  intensity: number
  /** Hex colour, as the renderer holds it. */
  color: string
  position: { x: number; y: number; z: number }
  /** Unit direction from the light's target toward the light. */
  direction: { x: number; y: number; z: number }
  /**
   * Angle between this light and the camera's own view direction, in degrees.
   *
   * The single most useful number here for a body lit from orbit: 0 means the
   * light sits directly behind the viewer and the whole visible disc is lit,
   * 90 puts the terminator across the middle of it, 180 is a fully dark face.
   */
  angleFromCameraDegrees: number
}

/** One item the 2D map drew, in canvas pixels. */
export interface DrawnItem {
  id: string
  x: number
  y: number
}

export interface DebugHandle {
  mode: SceneModeId
  frame: number
  worldTime: number
  /** Supplied by a host that renders: draw calls in 3D, sprites drawn in 2D. */
  renderInfo?: { calls: number; triangles: number } | { sprites: number }
  pick(id: string): void
  /** Populated by debugSources.ts; audio state for diagnosis. */
  audio?: () => Record<string, unknown>
  /**
   * Supplied by a 3D host (wireDebugHandle.ts). Walks the live scene and reports where every
   * mesh actually lands on screen.
   *
   * This exists because "that object looks wrong" is not a diagnosis. Guessing
   * from a screenshot has cost this project whole sessions; reading the real
   * transform takes one call.
   */
  inspect?: () => InspectedObject[] | DrawnItem[]
  /**
   * Supplied by a 3D host (wireDebugHandle.ts). Every light in the active scene, with the angle each makes to the camera.
   * The number that says whether a body seen from orbit should read as lit.
   */
  lights?: () => InspectedLight[]
  /**
   * Populated by debugSources.ts. Scrubs the engine clock, so the whole day
   * cycle can be inspected without waiting a minute per rotation.
   */
  setTime?: (seconds: number) => void
  /**
   * Populated by debugSources.ts. Forces every region's vegetation, so the
   * long ecology game can be inspected without playing sixty game-days for
   * each check.
   */
  setVegetation?: (value: number) => void
  /** Populated by debugSources.ts. Live worm sightings, for driver scripts. */
  worms?: () => { fieldId: string; atTime: number }[]
  /**
   * Populated by debugSources.ts. Stages a worm attack on a field.
   *
   * Worms only take crews working a *harvester*, which has to be bought from
   * the smugglers first — so reaching a real attack takes a long game, and
   * checking that the sign draws should not.
   */
  signWorm?: (fieldId: string) => void
  /** Populated by debugSources.ts. Reveals every deep-desert site at once. */
  /** Populated by ThreeContainer. Reveals every deep-desert site at once. */
  revealSites?: () => void
  /**
   * Populated by debugSources.ts. Puts the player at a location outright.
   *
   * Travel range is deliberately tight early on, so reaching the far side of
   * the map to check that somebody is standing there takes most of a game.
   */
  teleport?: (villageId: string) => void
  /**
   * Populated by debugSources.ts. Issues a harvester to every crew.
   *
   * Buying one takes an act's worth of spice, and checking that the machine
   * draws on the sand should not.
   */
  giveHarvester?: () => void
  /** Populated by debugSources.ts. Issues any equipment kind to every crew. */
  giveEquipment?: (kind: string) => void
  /** Populated by debugSources.ts. Ends the run with a chosen ending. */
  endRun?: (ending: string) => void
  /**
   * Populated by debugSources.ts. A small snapshot of engine state, so a
   * driver script can tell "the click did nothing" from "the engine refused"
   * without reading the DOM.
   */
  player?: () => {
    state: string
    location: string
    travelTarget: string | null
    spice: number
    inDialogue: boolean
    /**
     * Written once at campaign creation (03-opening-experience.md "Title
     * and run setup") — exposed here so an E2E driver can prove the New
     * Campaign setup panel's choice actually reached engine state, without
     * reading the DOM (chunk W3b's difficulty-immutability check).
     */
    difficulty: Difficulty
  }
  /**
   * Populated by debugSources.ts. Read-only campaign state hash
   * (game-engine/state/hash.ts) — never mutates `world`. Closes WP01's
   * "hashState has zero production callers" carry-forward: a browser trace
   * can call this before and after a reload and compare the two strings
   * directly, instead of eyeballing individual fields for drift.
   */
  hashState?: () => string
  /**
   * Populated by debugSources.ts (WP04 W4b). state/parityView.ts's
   * parityHash(world) — the cross-runtime hash e2e/parity.spec.ts compares,
   * over the view excluding `events` (parityView.ts's own
   * header). Read-only, like hashState.
   */
  parityHash?: () => string
  /** Populated by debugSources.ts (WP04 W4b). Full parityView(world) JSON —
   * parityHash alone proves THAT two states diverge, not WHERE; this is
   * 07's "both state summaries" on a reported divergence. */
  parityViewJSON?: () => string
  /**
   * Populated by debugSources.ts (WP04 W4b). Harness scaffolding, NOT a
   * trace command: sets `world.paused = true` (hash-excluded, W3i
   * precedent) so the ambient GameDriver rAF loop can never nudge
   * `world.time` between two Playwright round-trips. `advanceTo` un-pauses
   * for its own synchronous span and re-pauses after. Idempotent; call once
   * right after entering a fresh campaign, before any ambient frame runs.
   */
  pauseForParity?: () => void
  /**
   * Populated by debugSources.ts (WP04 W4b). Advances to EXACTLY
   * `targetSeconds` via one synchronous call to sim/advance.ts's
   * `advanceSeconds` — the SAME function the headless runner calls, so a
   * day boundary or travel arrival runs through one shared code path. Not
   * `setTime`: that does a raw `world.time =` write with no runtimeTick
   * call, relying on the next ambient frame to notice — exactly the
   * real-frame-timing drift this hash cannot tolerate (parityView.ts's
   * events citation). Returns parityHash() from inside the same
   * synchronous call, so no ambient frame can land between the two.
   */
  advanceTo?: (targetSeconds: number) => string
  /**
   * Populated by debugSources.ts (WP04 W4b). Dispatches ONE recorded trace
   * tuple (sim/trace.ts's `[eventName, payload]`) through the LIVE
   * EventBus — the production seam CommandWiring.ts registers and every UI
   * button uses (Round 9's labeled-affordance precedent). Returns
   * parityHash() atomically, same reason as `advanceTo`.
   */
  replay?: (entry: [string, unknown]) => string
}

/** The 3D-only fields a rendering host passes to attachDebugHandle. */
export type DebugExtras = Pick<DebugHandle, 'inspect' | 'lights' | 'renderInfo'>
