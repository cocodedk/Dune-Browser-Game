// src/game-engine/theReturn/theReturn.ts
// PURE Return rules: bringing water back to a region. The long game, and the
// sharpest trade-off in the design.
//
// The Return produces no glass. It competes directly with harvesting for
// bodies, and past a threshold it permanently kills the glass blows that would
// have enriched the region later. Bringing water back to the Deeps is a bet
// against your own income, and that is exactly the point.

export const GROWTH_PER_TEAM_DAY = 0.5
export const SPRING_MULTIPLIER = 2
export const TEAM_SIZE = 20
export const DECAY_PER_DAY = 0.2

/** Below this, untended water drains away. */
export const DECAY_THRESHOLD = 30
/** Morale floor and travel safety. */
export const SETTLED_THRESHOLD = 30
/** Loyalty floor — and glass blows stop. */
export const GREEN_THRESHOLD = 60

export const MORALE_FLOOR_BONUS = 10
export const LOYALTY_FLOOR_BONUS = 20

export const WINDTRAP_DAYS_BASE = 5
export const WINDTRAP_DAYS_SKILLED = 3

export interface RegionReturn {
  regionId: string
  water: number
  springs: number
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, value))
}

/**
 * Daily water change for a region.
 *
 * `workers` counts only crews actually assigned to Return work and holding a bulb
 * cache; everyone else contributes nothing, which is what makes the labour
 * cost real.
 */
export function returnDay(
  region: RegionReturn,
  workers: number,
  ecologySkill: number,
  hasBulbCache: boolean,
): RegionReturn {
  const teams = hasBulbCache ? Math.floor(Math.max(0, workers) / TEAM_SIZE) : 0

  if (teams === 0) {
    // Untended water drains away, but only below the settled threshold: past
    // that the water has taken hold and stays on its own.
    if (region.water >= DECAY_THRESHOLD) return region
    return { ...region, water: clamp(region.water - DECAY_PER_DAY) }
  }

  const skillFactor = 1 + Math.max(0, ecologySkill) / 200
  const springFactor = region.springs > 0 ? SPRING_MULTIPLIER : 1
  const growth = GROWTH_PER_TEAM_DAY * teams * skillFactor * springFactor

  return { ...region, water: clamp(region.water + growth) }
}

/** Days to raise a windtrap, shortened by an experienced crew. */
export function windtrapBuildDays(ecologySkill: number): number {
  return ecologySkill >= 50 ? WINDTRAP_DAYS_SKILLED : WINDTRAP_DAYS_BASE
}

/** Morale floor conferred on wrecks in this region. */
export function moraleFloorFor(region: RegionReturn): number {
  return region.water >= SETTLED_THRESHOLD ? MORALE_FLOOR_BONUS : 0
}

/** Loyalty floor conferred on wrecks in this region. */
export function loyaltyFloorFor(region: RegionReturn): number {
  return region.water >= GREEN_THRESHOLD ? LOYALTY_FLOOR_BONUS : 0
}

/** Whether travel accidents can occur here. */
export function travelSafe(region: RegionReturn): boolean {
  return region.water >= SETTLED_THRESHOLD
}

/**
 * Whether new glass can still blow here.
 *
 * The twist: greening a region past 60 permanently ends its glass blows. The
 * player is trading future income for loyalty and stability, and the game
 * should never soften that.
 */
export function glassBlowsPossible(region: RegionReturn): boolean {
  return region.water < GREEN_THRESHOLD
}

/** Regions counted as green for the Return ending. */
export function greenRegionCount(regions: readonly RegionReturn[]): number {
  return regions.filter(r => r.water >= GREEN_THRESHOLD).length
}

/** Highest water across all regions — the Act 2 exit gate reads this. */
export function maxWater(regions: readonly RegionReturn[]): number {
  return regions.reduce((max, r) => Math.max(max, r.water), 0)
}
