// src/ui/actTwoObjective.ts
// Saltglass SA6: the banner names ONE next action for act 2, chosen from
// state, as actOneObjective.ts does for act 1. The owner finished act 1 and
// said "act 1 ends, but I don't know what to do next".
//
// Act 2 ends with water in one region at ACT2_REGION_WATER and charisma at
// ACT2_CHARISMA (acts/transitions.ts). Water comes back only where a crew of
// TEAM_SIZE or more plants while it carries a bulb cache (theReturn.ts,
// upkeepRun.ts); the cache is sold at Ninefathom from act 2 on and handed
// to a crew at its market. Charisma comes from tithes paid in full.
//
// Order: (h) a crew is prospecting while a found field with glass left has
// no crew (SA9: act 1 leaves the skiff crew prospecting, and the tithes
// cannot be paid in full without it), also once act 1's goals are met and
// before the act moves on; (0) the crews will not cover the next tithe (naming the planting
// step it hides, if any); then, while the water
// is short: (0b) with no crew big enough to plant, win one; (1) buy a bulb cache, (2) give it to a big enough crew, (3) set
// that crew to plant, (4) keep planting; then (5) pay tithes in full for
// charisma. PURE: reads `world` only.

import type { WorldState } from '../types'
import type { TroopGroup } from '../game-engine/troops/types'
import { TEAM_SIZE, maxWater } from '../game-engine/theReturn/theReturn'
import { BULB_CACHE_PRICE } from '../game-engine/market/market'
import { ACT2_CHARISMA, ACT2_REGION_WATER } from '../game-engine/acts/transitions'
import { builtEndReached } from '../game-engine/acts/builtEnd'
import { MIN_TASK_SIZE } from '../game-engine/troops/types'
import { recommendedField } from '../game-engine/troops/harvestRecommendation'
import { titheOutlook } from './titheOutlook'
import { actOneDone } from './actOneObjective'

const ACT_ONE = 'act1'
const ACT_TWO = 'act2'
const HARVEST_TASK = 'harvest'
const PROSPECT_TASK = 'prospect'
const BULB_CACHE = 'bulb_cache'
const PLANT_TASK = 'ecology'

/** The crew a step names: where it stands and how many hands. */
export interface PlantCrew { id: string; placeId: string; place: string; size: number; here: boolean }

export type ActTwoStep =
  | { kind: 'harvest'; crew: PlantCrew; fieldId: string }
  | { kind: 'short'; have: number; due: number; dueDay: number; next: PlantingStep | null }
  | { kind: 'crew' }
  | { kind: 'buy'; glass: number; price: number }
  | { kind: 'give' }
  | { kind: 'plant'; crew: PlantCrew }
  | { kind: 'water'; water: number; crew: PlantCrew }
  | { kind: 'charisma'; charisma: number; due: number; dueDay: number }

/** The steps that get a crew planting, which a short tithe would otherwise hide. */
export type PlantingStep = Extract<ActTwoStep, { kind: 'crew' | 'buy' | 'give' | 'plant' }>

const bigEnough = (g: TroopGroup): boolean => g.size >= TEAM_SIZE

function plantCrew(world: WorldState, g: TroopGroup): PlantCrew {
  const place = world.villages.find(v => v.id === g.locationId)?.name ?? g.locationId
  return { id: g.id, placeId: g.locationId, place, size: g.size, here: world.player.location === g.locationId }
}

/** The big enough crew carrying a bulb cache, a planting one first, or null. */
function planter(world: WorldState): TroopGroup | null {
  const holders = new Set(world.equipment.filter(e => e.kind === BULB_CACHE).map(e => e.groupId))
  const crews = world.troopGroups.filter(g => bigEnough(g) && holders.has(g.id))
  return crews.find(g => g.task === PLANT_TASK) ?? crews[0] ?? null
}

const cacheInStore = (world: WorldState): boolean =>
  world.equipment.some(e => e.kind === BULB_CACHE && e.groupId === null)

/**
 * The next act 2 step, or null outside act 2, while the tithe card is open
 * (paying is then the only action), or once the built game has ended.
 */
export function actTwoStep(world: WorldState): ActTwoStep | null {
  if (world.pendingSettlement !== null || builtEndReached(world.flags)) return null
  if (world.act === ACT_ONE && actOneDone(world)) return harvestStep(world)
  if (world.act !== ACT_TWO) return null
  const harvest = harvestStep(world)
  if (harvest) return harvest
  const { due, dueDay, have, onTrack } = titheOutlook(world)
  const water = maxWater(world.returnState)
  const planting = water < ACT2_REGION_WATER ? plantingStep(world, water) : null
  // The short tithe comes first, but carries the planting step it hides, so
  // a player who falls short before planting is still told how to start.
  if (!onTrack) return { kind: 'short', have, due, dueDay, next: planting?.kind === 'water' ? null : planting }
  if (planting) return planting
  if (world.charisma < ACT2_CHARISMA) return { kind: 'charisma', charisma: world.charisma, due, dueDay }
  return null
}

/** A prospecting crew able to work, and the nearest found field with glass left that no crew harvests, or null. */
function harvestStep(world: WorldState): Extract<ActTwoStep, { kind: 'harvest' }> | null {
  const crew = world.troopGroups.find(g => g.task === PROSPECT_TASK && g.size >= MIN_TASK_SIZE)
  if (!crew) return null
  const worked = new Set(world.troopGroups.filter(g => g.task === HARVEST_TASK).map(g => g.taskTargetId))
  const from = world.villages.find(v => v.id === crew.locationId)?.position ?? { x: 0, y: 0 }
  const field = recommendedField(from, world.glassFields.filter(f => !worked.has(f.id)))
  return field ? { kind: 'harvest', crew: plantCrew(world, crew), fieldId: field.id } : null
}

/** While the water is short: the step toward a crew planting, or keep planting. */
function plantingStep(world: WorldState, water: number): PlantingStep | Extract<ActTwoStep, { kind: 'water' }> {
  const crew = planter(world)
  // Storms can cut every crew below a planting team: a cache would help no one yet.
  if (!crew && !world.troopGroups.some(bigEnough)) return { kind: 'crew' }
  if (!crew) {
    // A cache held by a crew too small to plant is lost: no command takes gear back.
    return cacheInStore(world) ? { kind: 'give' } : { kind: 'buy', glass: world.player.glass, price: BULB_CACHE_PRICE }
  }
  if (crew.task !== PLANT_TASK) return { kind: 'plant', crew: plantCrew(world, crew) }
  return { kind: 'water', water, crew: plantCrew(world, crew) }
}
