// src/game-engine/theReturn/theReturn.test.ts

import { describe, it, expect } from 'vitest'
import {
  returnDay,
  windtrapBuildDays,
  moraleFloorFor,
  loyaltyFloorFor,
  travelSafe,
  glassBlowsPossible,
  greenRegionCount,
  maxWater,
  TEAM_SIZE,
  DECAY_THRESHOLD,
  SETTLED_THRESHOLD,
  GREEN_THRESHOLD,
  GROWTH_PER_TEAM_DAY,
} from './theReturn'
import type { RegionReturn } from './theReturn'

function region(overrides: Partial<RegionReturn> = {}): RegionReturn {
  return { regionId: 'r1', water: 0, springs: 0, ...overrides }
}

// ---------------------------------------------------------------------------
// Growth
// ---------------------------------------------------------------------------

describe('returnDay: growth', () => {
  it('grows with a full team holding a bulb cache', () => {
    const after = returnDay(region(), TEAM_SIZE, 0, true)
    expect(after.water).toBeCloseTo(GROWTH_PER_TEAM_DAY, 6)
  })

  it('does nothing without a bulb cache', () => {
    // Labour alone is not enough; the equipment gate is what makes the Return a
    // purchase decision as well as a staffing one.
    expect(returnDay(region({ water: 50 }), 100, 50, false).water).toBe(50)
  })

  it('ignores a partial team', () => {
    expect(returnDay(region(), TEAM_SIZE - 1, 0, true).water).toBe(0)
  })

  it('scales with the number of full teams', () => {
    const one = returnDay(region(), TEAM_SIZE, 0, true).water
    const three = returnDay(region(), TEAM_SIZE * 3, 0, true).water
    expect(three).toBeCloseTo(one * 3, 6)
  })

  it('grows faster with skill and with a spring', () => {
    const plain = returnDay(region(), TEAM_SIZE, 0, true).water
    const skilled = returnDay(region(), TEAM_SIZE, 100, true).water
    const withSpring = returnDay(region({ springs: 1 }), TEAM_SIZE, 0, true).water
    expect(skilled).toBeGreaterThan(plain)
    expect(withSpring).toBeCloseTo(plain * 2, 6)
  })

  it('never exceeds 100', () => {
    expect(returnDay(region({ water: 99.9 }), TEAM_SIZE * 20, 100, true).water)
      .toBe(100)
  })
})

// ---------------------------------------------------------------------------
// Decay
// ---------------------------------------------------------------------------

describe('returnDay: decay', () => {
  it('dies back when untended below the threshold', () => {
    const after = returnDay(region({ water: 20 }), 0, 0, true)
    expect(after.water).toBeLessThan(20)
  })

  it('holds on once rooted at or above the threshold', () => {
    // Past the settled threshold the planting sustains itself; otherwise every
    // gain would evaporate the moment a crew was reassigned.
    expect(returnDay(region({ water: DECAY_THRESHOLD }), 0, 0, true).water)
      .toBe(DECAY_THRESHOLD)
  })

  it('never decays below zero', () => {
    expect(returnDay(region({ water: 0 }), 0, 0, true).water).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// Thresholds
// ---------------------------------------------------------------------------

describe('thresholds', () => {
  it('confers a morale floor once settled', () => {
    expect(moraleFloorFor(region({ water: SETTLED_THRESHOLD - 1 }))).toBe(0)
    expect(moraleFloorFor(region({ water: SETTLED_THRESHOLD }))).toBeGreaterThan(0)
  })

  it('confers a loyalty floor only once fully green', () => {
    expect(loyaltyFloorFor(region({ water: GREEN_THRESHOLD - 1 }))).toBe(0)
    expect(loyaltyFloorFor(region({ water: GREEN_THRESHOLD }))).toBeGreaterThan(0)
  })

  it('makes travel safe once settled', () => {
    expect(travelSafe(region({ water: SETTLED_THRESHOLD - 1 }))).toBe(false)
    expect(travelSafe(region({ water: SETTLED_THRESHOLD }))).toBe(true)
  })

  it('permanently ends glass blows once green — the central trade', () => {
    // Greening a region is a bet against your own future income. The game must
    // never soften this; it is the whole tension of the system.
    expect(glassBlowsPossible(region({ water: GREEN_THRESHOLD - 1 }))).toBe(true)
    expect(glassBlowsPossible(region({ water: GREEN_THRESHOLD }))).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Windtraps
// ---------------------------------------------------------------------------

describe('windtrapBuildDays', () => {
  it('is faster for an experienced crew', () => {
    expect(windtrapBuildDays(60)).toBeLessThan(windtrapBuildDays(10))
  })

  it('switches at the skill threshold', () => {
    expect(windtrapBuildDays(49)).toBe(5)
    expect(windtrapBuildDays(50)).toBe(3)
  })
})

// ---------------------------------------------------------------------------
// Aggregates used by the act machine
// ---------------------------------------------------------------------------

describe('aggregates', () => {
  const regions = [
    region({ regionId: 'a', water: 65 }),
    region({ regionId: 'b', water: 30 }),
    region({ regionId: 'c', water: 80 }),
  ]

  it('counts green regions for the Return ending', () => {
    expect(greenRegionCount(regions)).toBe(2)
  })

  it('reports the highest water for the act 2 gate', () => {
    expect(maxWater(regions)).toBe(80)
  })

  it('handles an empty region list', () => {
    expect(greenRegionCount([])).toBe(0)
    expect(maxWater([])).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// The labour trade
// ---------------------------------------------------------------------------

describe('the Return trade', () => {
  it('takes many crew-days to reach green, so it is a real commitment', () => {
    // One team, no spring, average skill: greening a region must cost a
    // large fraction of an act, or the trade against harvesting is trivial.
    let r = region()
    let days = 0
    while (r.water < GREEN_THRESHOLD && days < 1000) {
      r = returnDay(r, TEAM_SIZE, 40, true)
      days += 1
    }
    expect(days).toBeGreaterThan(60)
    expect(days).toBeLessThan(1000)
  })

  it('is meaningfully faster with springs and a skilled crew', () => {
    let r = region({ springs: 1 })
    let days = 0
    while (r.water < GREEN_THRESHOLD && days < 1000) {
      r = returnDay(r, TEAM_SIZE * 2, 100, true)
      days += 1
    }
    expect(days).toBeLessThan(30)
  })
})
