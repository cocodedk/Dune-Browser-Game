// src/game-engine/economy/raidTarget.test.ts

import { describe, it, expect } from 'vitest'
import { raidTarget } from './raidTarget'
import type { WreckState } from '../wreck/types'
import type { TroopGroup } from '../troops/types'

function wreck(villageId: string, pledgedToPlayer = true): WreckState {
  return { villageId, pledgedToPlayer, fremenWorkers: 0 } as WreckState
}

function crew(locationId: string, size: number, military: number): TroopGroup {
  return {
    id: `group_${locationId}_${size}`, homeWreckId: locationId, locationId,
    size, skills: { glass: 0, prospect: 0, military, ecology: 0 },
    morale: 50, task: 'idle', taskTargetId: null, changeoverDaysLeft: 0,
  } as TroopGroup
}

describe('raidTarget', () => {
  it('picks the weakest pledged wreck', () => {
    const target = raidTarget({
      wrecks: [wreck('a'), wreck('b'), wreck('c')],
      troopGroups: [crew('a', 30, 50), crew('b', 10, 50), crew('c', 20, 50)],
    })
    expect(target?.villageId).toBe('b')
  })

  it('picks the first wreck on a tie', () => {
    const target = raidTarget({
      wrecks: [wreck('a'), wreck('b'), wreck('c')],
      troopGroups: [crew('a', 30, 50), crew('b', 15, 100), crew('c', 30, 50)],
    })
    expect(target?.villageId).toBe('a')
  })

  it('skips wrecks not pledged to the player', () => {
    const target = raidTarget({
      wrecks: [wreck('a', false), wreck('b')],
      troopGroups: [crew('b', 30, 50)],
    })
    expect(target?.villageId).toBe('b')
  })

  it('returns null when no wreck is pledged', () => {
    expect(raidTarget({ wrecks: [wreck('a', false)], troopGroups: [] })).toBeNull()
  })
})
