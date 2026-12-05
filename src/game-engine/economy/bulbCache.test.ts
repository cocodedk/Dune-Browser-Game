// SA3: act 2's water goal needs a bulb cache, and the market is the one
// place that sells it, from act 2 on. Bought, issued and planted with, it
// must raise a region's water through the real day run.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { buyEquipment, checkBuy } from './marketOps'
import { runReturnDay } from './upkeepRun'
import { world, setWorld, createInitialState } from '../GameState'
import { BULB_CACHE_PRICE } from '../market/market'
import { TEAM_SIZE } from '../theReturn/theReturn'

vi.mock('../../EventBus', () => ({
  EventBus: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

const BULBS = 'bulb_cache'
/** Two whole planting teams. */
const CREW_SIZE = 2 * TEAM_SIZE

beforeEach(() => {
  setWorld(createInitialState())
  world.player.glass = BULB_CACHE_PRICE
  world.player.location = world.villages.find(v => v.kind === 'smuggler_den')!.id
})

describe('the bulb cache', () => {
  it('is not sold in act 1', () => {
    world.act = 'act1'
    expect(checkBuy(BULBS)).toEqual({ ok: false, reason: 'unknown-item' })
  })

  it('is sold in act 2 for its price', () => {
    world.act = 'act2'
    buyEquipment(BULBS)
    expect(world.equipment.map(e => e.kind)).toEqual([BULBS])
    expect(world.player.glass).toBe(0)
  })

  it('lets a crew of 40 planting with it raise water', () => {
    world.act = 'act2'
    buyEquipment(BULBS)
    const regionId = world.returnState[0]!.regionId
    world.troopGroups = [{
      id: 'planters', homeWreckId: regionId, locationId: regionId, size: CREW_SIZE,
      skills: { glass: 0, prospect: 0, military: 0, ecology: 0 }, morale: 50,
      task: 'ecology', taskTargetId: regionId, changeoverDaysLeft: 0,
    }]
    world.equipment[0]!.groupId = 'planters'
    const before = world.returnState[0]!.water
    runReturnDay()
    expect(world.returnState[0]!.water).toBeGreaterThan(before)
  })
})
