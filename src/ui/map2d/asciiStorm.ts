// src/ui/map2d/asciiStorm.ts
// PURE ASCII swirl for Grey storms on the 2D map: many small characters laid
// along spiral arms that turn slowly with game time, all inside the storm's
// circle, and where each storm patch lands on the canvas. drawMap.ts draws the
// characters; the debug handle lists the same patches, so a test can check a
// storm is drawn where the engine says.

import { SOURCE_WIDTH } from '../../data/mapSize'
import { STORM_RADIUS, type Storm } from '../../game-engine/grey/storms'
import { positionToCanvas, type Point } from './positionToCanvas'
import { seededRandom } from './seededRandom'

// STORM_RADIUS (grey/storms.ts) is the drawn radius too. Offsets are in source
// units scaled by width alone, so a patch is round in pixels even though the
// map stretches height differently.
/** One character's height (font size) in source units. */
export const STORM_GLYPH_SIZE = 5
/** Characters drawn per storm; a fixed cap, so drawing cost never grows. */
export const STORM_GLYPH_COUNT = 360
/** Characters a storm can show, light (rim) to heavy (core). */
export const STORM_GLYPHS = '.,:;~+*#%'
/** The art spec's ASCII font: the system monospace stack, nothing downloaded. */
export const STORM_FONT_FAMILY = 'ui-monospace, Menlo, Consolas, monospace'
/** Spiral arms per storm. */
export const STORM_ARMS = 3
/** How many times each arm winds round from the eye to the rim. */
export const STORM_ARM_TURNS = 0.9
/** How fast the swirl turns, in radians per game second. */
export const STORM_SPIN_PER_SECOND = 0.6
/** The calm eye, as a fraction of the radius, where no character sits. */
export const STORM_EYE = 0.12
/** How far a character may stray off its arm's line, in radians. */
const ARM_SPREAD = 0.9
/** How far a character's weight may stray from its radial band, in glyph steps. */
const WEIGHT_JITTER = 1.5
/** Fixed seed, so every storm shares one layout and a frame allocates nothing. */
const LAYOUT_SEED = 7919

/** Distinct starting angles a storm can take, one per degree. */
const START_ANGLES = 360
/** 31, the usual small prime for a string hash. */
const HASH_MULTIPLIER = 31
const HASH_MODULUS = 4294967296
const TAU = 2 * Math.PI

/** One storm patch: the storm's id and its centre in canvas pixels. */
export interface StormPatch extends Point {
  id: string
}

/** Each character's place on the swirl at time 0: radius fraction, angle, glyph. */
const LAYOUT_RADIUS = new Float64Array(STORM_GLYPH_COUNT)
const LAYOUT_ANGLE = new Float64Array(STORM_GLYPH_COUNT)
const LAYOUT_GLYPH: string[] = []
{
  const random = seededRandom(LAYOUT_SEED)
  const perArm = Math.ceil(STORM_GLYPH_COUNT / STORM_ARMS)
  for (let i = 0; i < STORM_GLYPH_COUNT; i++) {
    const arm = i % STORM_ARMS
    // Square root spreads characters evenly by area from the eye outward.
    const along = Math.sqrt((Math.floor(i / STORM_ARMS) + random()) / perArm)
    const t = STORM_EYE + (1 - STORM_EYE) * Math.min(along, 1)
    LAYOUT_RADIUS[i] = t
    LAYOUT_ANGLE[i] = (arm / STORM_ARMS) * TAU + t * STORM_ARM_TURNS * TAU + (random() - 0.5) * ARM_SPREAD
    const weight = (1 - t) * (STORM_GLYPHS.length - 1) + (random() - 0.5) * WEIGHT_JITTER
    LAYOUT_GLYPH.push(STORM_GLYPHS[Math.max(0, Math.min(STORM_GLYPHS.length - 1, Math.round(weight)))])
  }
}

/** A stable number for a storm id, so its look never depends on list order. */
function hashId(id: string): number {
  let hash = 0
  for (const ch of id) hash = (hash * HASH_MULTIPLIER + ch.charCodeAt(0)) % HASH_MODULUS
  return hash
}

/**
 * Visit every character of storm `id` at engine time `time` (game seconds):
 * its offset from the storm's centre in source units and its glyph. The swirl
 * turns with time; each storm starts at its own angle. Every character's box
 * stays inside `radius`.
 */
export function forEachStormGlyph(
  id: string, time: number, visit: (dx: number, dy: number, glyph: string) => void, radius: number = STORM_RADIUS,
): void {
  const reach = radius - STORM_GLYPH_SIZE / 2
  const turn = (hashId(id) % START_ANGLES) / START_ANGLES * TAU - time * STORM_SPIN_PER_SECOND
  for (let i = 0; i < STORM_GLYPH_COUNT; i++) {
    const r = LAYOUT_RADIUS[i] * reach
    const angle = LAYOUT_ANGLE[i] + turn
    visit(r * Math.cos(angle), r * Math.sin(angle), LAYOUT_GLYPH[i])
  }
}

/** Source units to pixels on a canvas `width` pixels wide: round, so scaled by width alone. */
export function stormScale(width: number): number {
  return width / SOURCE_WIDTH
}

/** A storm patch's radius in pixels on a canvas `width` pixels wide. */
export function stormRadiusPx(width: number): number {
  return STORM_RADIUS * stormScale(width)
}

/** Where each storm is drawn on a canvas of this size, in canvas pixels. */
export function stormPatches(storms: readonly Storm[], width: number, height: number): StormPatch[] {
  return storms.map(storm => ({ id: storm.id, ...positionToCanvas(storm, width, height) }))
}
