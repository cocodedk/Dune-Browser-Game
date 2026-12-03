// src/game-engine/grey/stormEffects.test.ts
import { describe, it, expect } from 'vitest'
import regionsData from '../../data/regions.json'
import { INITIAL_TROOP_GROUPS } from '../../data/troopGroups'
import { findChance, FIELD_FIND_SHARE } from '../troops/prospect'
import { resolveBurial, BURIAL_CASUALTY_FRACTION } from '../troops/harvest'
import { advanceStorm, STORM_RADIUS, STORM_SPAWN_CHANCE, STORM_SPEED, type Storm } from './storms'
import {
  underStorm, hasMapPlace, UNPLACED_POSITION, glassDrop, stormFieldStrength, stormFieldsDay,
  GLASS_DROP_X, STORM_FIELD_DAYS, STORM_FIELD_DENSITY, FIELD_CAPACITY_PER_DENSITY,
} from './stormEffects'

const DUE_EAST: Storm = { id: 'storm_1', x: 0, y: 250, heading: 0 }
const PLACES = [
  { id: 'west_place', position: { x: 100, y: 250 } },
  { id: 'mid_place', position: { x: 390, y: 260 } },
]

describe('underStorm', () => {
  it('catches a point the day path crosses, though both of its stops are out of reach', () => {
    const midway = { x: STORM_SPEED / 2, y: 250 }
    expect(STORM_SPEED / 2).toBeGreaterThan(STORM_RADIUS) // neither stop alone reaches it
    expect(underStorm([DUE_EAST], midway)).toBe(true)
  })

  it('misses a point just beyond the storm radius from the path', () => {
    expect(underStorm([DUE_EAST], { x: STORM_SPEED / 2, y: 250 + STORM_RADIUS + 1 })).toBe(false)
  })

  it('tells a field with no place on the map from a placed one', () => {
    expect(hasMapPlace(UNPLACED_POSITION)).toBe(false)
    expect(hasMapPlace({ x: 90, y: 300 })).toBe(true)
  })

  it('misses everything on a calm map', () => {
    expect(underStorm([], { x: 0, y: 250 })).toBe(false)
  })
})

describe('resolveBurial', () => {
  it('buries part of a harvester crew without a thopter', () => {
    expect(resolveBurial(true, false, true)).toEqual({ hit: true, casualtyFraction: BURIAL_CASUALTY_FRACTION })
  })

  it('lets a thopter lift a harvester crew clear', () => {
    expect(resolveBurial(true, true, true)).toEqual({ hit: true, casualtyFraction: 0 })
  })

  it('leaves hand crews and crews off the path alone', () => {
    expect(resolveBurial(false, false, true).hit).toBe(false)
    expect(resolveBurial(true, false, false).hit).toBe(false)
  })
})

describe('glassDrop', () => {
  it('drops exactly once per crossing, on the middle of the map, on the storm path', () => {
    const storm: Storm = { id: 'storm_2', x: 0, y: 100, heading: 0.2 }
    const drops = []
    for (let s = storm; s.x < GLASS_DROP_X * 2; s = advanceStorm(s)) {
      const drop = glassDrop(s)
      if (drop) drops.push(drop)
    }
    expect(drops).toHaveLength(1)
    expect(drops[0].x).toBe(GLASS_DROP_X)
    expect(drops[0].y).toBeCloseTo(100 + Math.tan(0.2) * GLASS_DROP_X, 9)
  })
})

describe('stormFieldsDay', () => {
  const crossing: Storm = { ...DUE_EAST, x: GLASS_DROP_X - 1 }

  it('leaves a field named for the nearest place, on the trail', () => {
    const { fields, added } = stormFieldsDay([], [crossing], PLACES, 10)
    expect(added).toHaveLength(1)
    expect(fields).toEqual(added)
    const capacity = STORM_FIELD_DENSITY * FIELD_CAPACITY_PER_DENSITY
    expect(added[0]).toEqual({
      id: 'field_mid_place_glass_0', regionId: 'mid_place', position: { x: GLASS_DROP_X, y: 250 },
      discovered: true, density: STORM_FIELD_DENSITY, capacity, remaining: capacity, bornDay: 10,
    })
  })

  it('fades the field day by day until it is spent', () => {
    let fields = stormFieldsDay([], [crossing], PLACES, 10).fields
    const left: number[] = []
    for (let day = 11; day <= 10 + STORM_FIELD_DAYS; day++) {
      fields = stormFieldsDay(fields, [], PLACES, day).fields
      left.push(fields[0].remaining)
    }
    for (let i = 1; i < left.length; i++) expect(left[i]).toBeLessThan(left[i - 1])
    expect(left[0]).toBeCloseTo(fields[0].capacity * stormFieldStrength(10, 11), 9)
    expect(left[left.length - 1]).toBe(0)
  })

  it('never refills glass a crew already took, and leaves other fields alone', () => {
    const taken = { ...stormFieldsDay([], [crossing], PLACES, 10).added[0], remaining: 1 }
    const authored = { ...taken, id: 'field_plain', bornDay: undefined, remaining: 5 }
    const { fields } = stormFieldsDay([taken, authored], [], PLACES, 11)
    expect(fields[0].remaining).toBe(1)
    expect(fields[1]).toBe(authored)
  })
})

describe('the combined new-field rate (for S111)', () => {
  it('is prospecting finds plus one field per storm, about one every 4.1 days', () => {
    const meanRichness = regionsData.reduce((sum, r) => sum + r.spice, 0) / regionsData.length
    const skill = INITIAL_TROOP_GROUPS[0].skills.prospect
    const prospectRate = findChance(skill, meanRichness, false) * FIELD_FIND_SHARE
    const combined = prospectRate + STORM_SPAWN_CHANCE
    expect(combined).toBeCloseTo(0.2442, 3)
    expect(1 / combined).toBeCloseTo(4.1, 1)
  })
})
