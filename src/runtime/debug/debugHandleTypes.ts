// src/runtime/debug/debugHandleTypes.ts
// The shape of window.__DUNE__ — the observation surface for Playwright.
//
// E2E must never assert on pixels: pixel comparison is both slow and flaky.
// Instead we expose the facts a test actually cares about — is it rendering,
// which mode, how many sprites drawn —
// and let assertions run against those.
//
// This is the TYPE surface only. DebugHandle.ts attaches and detaches the
// handle; debugSources.ts fills in the engine affordances; the 2D map
// (debugExtras2d.ts) supplies the render extras (inspect, renderInfo).

import type { SceneModeId, Difficulty } from '../../types'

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
  /** Supplied by the 2D map: sprites drawn. */
  renderInfo?: { sprites: number }
  pick(id: string): void
  /** Populated by debugSources.ts; audio state for diagnosis. */
  audio?: () => Record<string, unknown>
  /**
   * Supplied by the 2D map (debugExtras2d.ts). Reports where every drawn
   * item actually lands on screen.
   *
   * This exists because "that object looks wrong" is not a diagnosis. Guessing
   * from a screenshot has cost this project whole sessions; reading the real
   * transform takes one call.
   */
  inspect?: () => DrawnItem[]
  /**
   * Populated by debugSources.ts. Scrubs the engine clock, so the whole day
   * cycle can be inspected without waiting a minute per rotation.
   */
  setTime?: (seconds: number) => void
  /**
   * Populated by debugSources.ts. Forces every region's water, so the
   * long Return game can be inspected without playing sixty game-days for
   * each check.
   */
  setWater?: (value: number) => void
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
   * Buying one takes an act's worth of glass, and checking that the machine
   * draws on the sand should not.
   */
  giveHarvester?: () => void
  /** Populated by debugSources.ts. Issues any equipment kind to every crew. */
  giveEquipment?: (kind: string) => void
  /**
   * Populated by debugSources.ts (Saltglass SEND). Puts the run in act 2
   * with its goals met, then runs the day runner's act check, so the real
   * stop at the last built act sets its flag.
   */
  meetActTwoGoals?: () => void
  /** Populated by debugSources.ts (Saltglass SA6). Puts the run where a real one
   * stands on the day act 2 begins (debugActTwo.ts), for the act-2 play spec. */
  startActTwo?: () => void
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
    glass: number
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

/** The fields the rendering host passes to attachDebugHandle. */
export type DebugExtras = Pick<DebugHandle, 'inspect' | 'renderInfo'>
