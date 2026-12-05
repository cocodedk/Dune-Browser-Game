import { describe, it, expect } from 'vitest'
import { world, setWorld, createInitialState } from '../../game-engine/GameState'
import { activeOpeningObjective } from '../../game-engine/acts/openingObjectives'
import { pledgedCount } from '../../game-engine/wreck/assignTask'
import { BULB_CACHE_PRICE } from '../../game-engine/market/market'
import { actOneStep } from '../../ui/actOneObjective'
import { actTwoStep } from '../../ui/actTwoObjective'
import { startActTwo } from './debugActTwo'

/** The fourth tithe on normal (cycle 3), as the actTwo agent met it on seed 1. */
const NORMAL_FOURTH_TITHE = 45
const FOURTH_DUE_DAY = 36

describe('startActTwo', () => {
  it('stands a fresh campaign where a real one starts act 2, so the banner says buy a bulb cache', () => {
    setWorld(createInitialState(1, 'normal'))
    startActTwo()
    expect(world.act).toBe('act2')
    expect(activeOpeningObjective(world)).toBeNull()
    expect(pledgedCount(world.wrecks)).toBe(3)
    expect(world.troopGroups.map(g => g.task)).toEqual(['harvest', 'harvest', 'harvest'])
    expect(world.tithe).toMatchObject({ amount: NORMAL_FOURTH_TITHE, nextDueDay: FOURTH_DUE_DAY })
    expect(actOneStep(world)).toBeNull()
    expect(actTwoStep(world)).toMatchObject({ kind: 'buy', price: BULB_CACHE_PRICE })
  })
})
