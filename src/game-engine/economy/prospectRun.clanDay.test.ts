// src/game-engine/economy/prospectRun.clanDay.test.ts
// S142: in act 1 the first hidden clan is found on a known day, with no luck
// roll, and the crew card's countdown names that day.

import { describe, it, expect, beforeEach } from 'vitest'
import { runProspectDay } from './prospectRun'
import { world, setWorld, createInitialState } from '../GameState'
import type { RngService } from '../rng/rng'
import type { TroopGroup } from '../troops/types'
import { clanFindCountdown, DAYS_WITHOUT_WRECK_FLAG, PROSPECT_DAYS_TO_WRECK } from '../troops/prospect'

/** Every roll misses: no deep-desert site and no ordinary find, ever. */
const MISS = 0.99
const missRng = (): RngService => ({
  next: () => MISS,
  int: (max: number) => Math.floor(MISS * max),
  pick: <T>(items: readonly T[]): T => items[0],
  state: () => ({ seed: 0, step: 0 }),
})

const crew = (id: string): TroopGroup => ({
  id, homeWreckId: 'saint_ebba', locationId: 'saint_ebba',
  size: 30, skills: { glass: 30, prospect: 25, military: 20, ecology: 15 },
  morale: 60, task: 'prospect', taskTargetId: null, changeoverDaysLeft: 0,
})

const hiddenClans = () => world.villages.filter(v => !v.discovered && v.owner === 'clans')

describe('runProspectDay: the clan find lands on its day (S142)', () => {
  beforeEach(() => {
    setWorld(createInitialState())
    world.troopGroups = [crew('group_a')]
  })

  it('finds the clan on exactly the counted day, with every luck roll missing', () => {
    const target = hiddenClans()[0]
    expect(clanFindCountdown(world)).toBe(PROSPECT_DAYS_TO_WRECK)
    for (let day = 1; day < PROSPECT_DAYS_TO_WRECK; day++) {
      runProspectDay(missRng())
      expect(target.discovered).toBe(false)
      expect(clanFindCountdown(world)).toBe(PROSPECT_DAYS_TO_WRECK - day)
    }
    runProspectDay(missRng())
    expect(target.discovered).toBe(true)
    expect(world.events[0].message).toContain('wreck')
  })

  it('counts one day however many crews prospect, and reveals one clan', () => {
    world.troopGroups = [crew('group_a'), crew('group_b')]
    const before = hiddenClans().length
    runProspectDay(missRng())
    expect(world.flags[DAYS_WITHOUT_WRECK_FLAG]).toBe(1)
    world.flags[DAYS_WITHOUT_WRECK_FLAG] = PROSPECT_DAYS_TO_WRECK - 1
    runProspectDay(missRng())
    expect(hiddenClans().length).toBe(before - 1)
  })

  it('does not count a day when no crew is out prospecting', () => {
    world.troopGroups = [{ ...crew('group_a'), changeoverDaysLeft: 1 }]
    runProspectDay(missRng())
    expect(world.flags[DAYS_WITHOUT_WRECK_FLAG]).toBeUndefined()
  })

  it('runs no countdown past act 1 or with no hidden clan left', () => {
    world.act = 'act2'
    expect(clanFindCountdown(world)).toBeNull()
    world.act = 'act1'
    for (const v of world.villages) if (v.owner === 'clans') v.discovered = true
    expect(clanFindCountdown(world)).toBeNull()
  })
})
