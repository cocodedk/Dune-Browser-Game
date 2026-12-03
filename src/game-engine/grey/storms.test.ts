// src/game-engine/grey/storms.test.ts
import { describe, it, expect } from 'vitest'
import { createRng } from '../rng/rng'
import { SOURCE_WIDTH, SOURCE_HEIGHT } from '../../data/mapSize'
import regionsData from '../../data/regions.json'
import { INITIAL_TROOP_GROUPS } from '../../data/troopGroups'
import { findChance, FIELD_FIND_SHARE } from '../troops/prospect'
import {
  stepStorms, STORM_SPAWN_CHANCE, STORM_DRAWS_PER_DAY, STORM_SPEED,
  STORM_CROSSING_DAYS, type Storm,
} from './storms'

const SEED = 38
const LONG_RUN_DAYS = 5000
/**
 * One binomial standard deviation over LONG_RUN_DAYS is about 23 spawns
 * (sqrt(5000 * 0.122 * 0.878)), 3.8% of the expected 611. The tolerance is
 * 10%, about 2.6 deviations: the seed is fixed, so this never flakes.
 */
const RATE_TOLERANCE = 0.1

function run(seed: number, days: number): { log: Storm[][]; spawns: number } {
  const rng = createRng({ seed, step: 0 })
  const seen = new Set<string>()
  const log: Storm[][] = []
  let storms: Storm[] = []
  for (let day = 0; day < days; day++) {
    storms = stepStorms(storms, rng)
    for (const s of storms) seen.add(s.id)
    log.push(storms)
  }
  return { log, spawns: seen.size }
}

describe('stepStorms', () => {
  it('gives the same path for the same seed', () => {
    expect(run(SEED, 200).log).toEqual(run(SEED, 200).log)
  })

  it('gives a different path for a different seed', () => {
    expect(run(SEED + 1, 200).log).not.toEqual(run(SEED, 200).log)
  })

  it('keeps every storm inside the map', () => {
    const { log, spawns } = run(SEED, 1000)
    expect(spawns).toBeGreaterThan(0)
    for (const storm of log.flat()) {
      expect(storm.x).toBeGreaterThanOrEqual(0)
      expect(storm.x).toBeLessThanOrEqual(SOURCE_WIDTH)
      expect(storm.y).toBeGreaterThanOrEqual(0)
      expect(storm.y).toBeLessThanOrEqual(SOURCE_HEIGHT)
    }
  })

  it('moves a storm one day east, drifting by its heading, keeping its id', () => {
    const storm: Storm = { id: 'storm_a', x: 100, y: 250, heading: Math.PI / 8 }
    const [moved] = stepStorms([storm], createRng({ seed: SEED, step: 0 }))
    expect(moved.id).toBe('storm_a')
    expect(moved.x).toBeCloseTo(100 + STORM_SPEED, 9)
    expect(moved.y).toBeCloseTo(250 + Math.tan(Math.PI / 8) * STORM_SPEED, 9)
  })

  it('rarely puts a storm on the north or south edge', () => {
    const storms = run(SEED, 1000).log.flat()
    const onEdge = storms.filter(s => s.y <= 0 || s.y >= SOURCE_HEIGHT)
    // Only an entry or exit roll of exactly 0 or 1 can; none does in 1000 days.
    expect(onEdge).toHaveLength(0)
  })

  it('keeps every storm on the map for exactly the crossing days', () => {
    const { log } = run(SEED, 1000)
    const days = new Map<string, number>()
    for (const storm of log.flat()) days.set(storm.id, (days.get(storm.id) ?? 0) + 1)
    const lastDay = log.length - 1
    const finished = [...days].filter(([id]) => !log[lastDay].some(s => s.id === id))
    expect(finished.length).toBeGreaterThan(0)
    // The spawn day at the west edge, then a step east a day; the step that
    // reaches the east edge takes it off the map.
    for (const [, count] of finished) expect(count).toBe(STORM_CROSSING_DAYS)
  })

  it('drops a storm once it leaves the map', () => {
    const storm: Storm = { id: 'storm_a', x: SOURCE_WIDTH - 1, y: 250, heading: 0 }
    const next = stepStorms([storm], createRng({ seed: SEED, step: 0 }))
    expect(next.some(s => s.id === 'storm_a')).toBe(false)
  })

  it('draws the same number of times every day, storm or not', () => {
    const rng = createRng({ seed: SEED, step: 0 })
    let storms: Storm[] = []
    for (let day = 1; day <= 100; day++) {
      storms = stepStorms(storms, rng)
      expect(rng.state().step).toBe(day * STORM_DRAWS_PER_DAY)
    }
  })

  it("spawns storms, one glass field each, at today's new-field rate", () => {
    const skill = INITIAL_TROOP_GROUPS[0].skills.prospect
    const regions = regionsData as { spice: number }[]
    const meanRichness = regions.reduce((sum, r) => sum + r.spice, 0) / regions.length
    const todayRate = findChance(skill, meanRichness, false) * FIELD_FIND_SHARE
    expect(STORM_SPAWN_CHANCE).toBeCloseTo(todayRate, 4)

    const { spawns } = run(SEED, LONG_RUN_DAYS)
    const expected = todayRate * LONG_RUN_DAYS
    expect(Math.abs(spawns - expected) / expected).toBeLessThan(RATE_TOLERANCE)
  })
})
