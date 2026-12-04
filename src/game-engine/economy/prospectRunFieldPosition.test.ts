// Found glass fields lie near their region's place, each at its own spot (S136),
// so the 2D map's field icons neither stack nor sit at the map's corner.

import { describe, it, expect, beforeEach } from 'vitest'
import { runProspectDay } from './prospectRun'
import { world, setWorld, createInitialState } from '../GameState'
import type { RngService } from '../rng/rng'
import { recommendedField } from '../troops/harvestRecommendation'

const REGION = 'saint_ebba'
/** No deep-desert site, a hit, and a table roll that lands on a field. */
const FIELD_DAY = [0.99, 0.0, 0.1]
const FINDS = 3
/** A found field lies within this many source units of its region's place. */
const NEAR = 90

function queuedRng(values: number[]): RngService {
  const queue = [...values]
  return {
    next: () => queue.shift() ?? 0,
    int: (max: number) => Math.floor((queue.shift() ?? 0) * max),
    pick: <T>(items: readonly T[]): T => items[0],
    state: () => ({ seed: 0, step: values.length - queue.length }),
  }
}

describe('runProspectDay: found field positions', () => {
  beforeEach(() => {
    setWorld(createInitialState())
    world.troopGroups = [{
      id: 'group_test', homeWreckId: REGION, locationId: REGION,
      size: 30, skills: { glass: 30, prospect: 25, military: 20, ecology: 15 },
      morale: 60, task: 'prospect', taskTargetId: null, changeoverDaysLeft: 0,
    }]
    // Past act 1, so no guaranteed clan find (S142) takes a field day.
    world.act = 'act2'
  })

  it('puts each found field near its region place, never on another', () => {
    const before = world.glassFields.length
    for (let i = 0; i < FINDS; i++) runProspectDay(queuedRng(FIELD_DAY))
    const found = world.glassFields.slice(before)
    expect(found).toHaveLength(FINDS)
    const place = world.villages.find(v => v.regionId === REGION)!
    for (const f of found) {
      expect(Math.hypot(f.position.x - place.position.x, f.position.y - place.position.y)).toBeLessThan(NEAR)
    }
    const spots = new Set(found.map(f => `${f.position.x},${f.position.y}`))
    expect(spots.size).toBe(FINDS)
  })

  it('leaves the opening pan the recommended field from its own place', () => {
    const before = world.glassFields.find(f => f.discovered && f.regionId === REGION)!
    for (let i = 0; i < FINDS; i++) runProspectDay(queuedRng(FIELD_DAY))
    const place = world.villages.find(v => v.regionId === REGION)!
    expect(recommendedField(place.position, world.glassFields)?.id).toBe(before.id)
  })
})
