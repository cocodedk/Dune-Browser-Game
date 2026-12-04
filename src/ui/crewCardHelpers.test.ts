// src/ui/crewCardHelpers.test.ts
// S142: the prospecting crew's countdown line.

import { describe, it, expect } from 'vitest'
import { clanCountdownText } from './crewCardHelpers'
import { createInitialState } from '../game-engine/GameState'
import { DAYS_WITHOUT_WRECK_FLAG, PROSPECT_DAYS_TO_WRECK } from '../game-engine/troops/prospect'
import type { TroopGroup } from '../game-engine/troops/types'

const prospector: TroopGroup = {
  id: 'group_a', homeWreckId: 'saint_ebba', locationId: 'saint_ebba',
  size: 30, skills: { glass: 30, prospect: 25, military: 20, ecology: 15 },
  morale: 60, task: 'prospect', taskTargetId: null, changeoverDaysLeft: 0,
}

describe('clanCountdownText', () => {
  it('names the days left while a crew prospects and a clan stays hidden', () => {
    const world = createInitialState()
    expect(clanCountdownText(prospector, world)).toBe(`Finds a clan in ${PROSPECT_DAYS_TO_WRECK} days`)
    world.flags[DAYS_WITHOUT_WRECK_FLAG] = PROSPECT_DAYS_TO_WRECK - 1
    expect(clanCountdownText(prospector, world)).toBe('Finds a clan in 1 day')
  })

  it('shows nothing for a crew not yet out prospecting', () => {
    const world = createInitialState()
    expect(clanCountdownText({ ...prospector, task: 'harvest' }, world)).toBeNull()
    expect(clanCountdownText({ ...prospector, changeoverDaysLeft: 1 }, world)).toBeNull()
  })
})
