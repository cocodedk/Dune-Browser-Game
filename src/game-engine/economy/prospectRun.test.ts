// src/game-engine/economy/prospectRun.test.ts
//
// Focused on the wreck-find outcome (S36): a hidden village can always be
// found by prospecting, with no Dragonfly. runProspectDay now takes an injected
// RngService (docs/PRD/game-completion/02-runtime-consolidation.md
// "Randomness") instead of calling Math.random() directly, so rolls are
// rigged with a fake service that returns a fixed queue of values rather
// than a Math.random spy.

import { describe, it, expect, beforeEach } from 'vitest'
import { runProspectDay } from './prospectRun'
import { world, setWorld, createInitialState } from '../GameState'
import { canUseDragonfly } from '../dragonfly/canUseDragonfly'
import type { RngService } from '../rng/rng'
import { CACHE_GLASS, DAYS_WITHOUT_WRECK_FLAG, FINDS_PER_REGION, PROSPECT_DAYS_TO_WRECK } from '../troops/prospect'

/** A fake RngService that returns a fixed queue of next() values in order. */
function queuedRng(values: number[]): RngService {
  const queue = [...values]
  return {
    next: () => queue.shift() ?? 0,
    int: (max: number) => Math.floor((queue.shift() ?? 0) * max),
    pick: <T>(items: readonly T[]): T => items[0],
    state: () => ({ seed: 0, step: values.length - queue.length }),
  }
}

/**
 * Rig one prospecting crew and queue the three rolls runProspectDay draws:
 * one for revealDesertSite's deep-desert check (set above DEEP_DESERT_CHANCE
 * so it exits before drawing further), then findRoll and tableRoll for the
 * crew's own roll. tableRoll >= 0.95 lands on the 'wreck' outcome.
 */
let rng: RngService

function riggedWreckRoll(): void {
  setWorld(createInitialState())
  // The canonical opening starts with no operational crew (00-index.md
  // "Opening state"; 02-runtime-consolidation.md "Crew lifecycle") — a new
  // campaign has none before the first pledge. This is a prospecting-mechanics
  // fixture, not an opening-state one, so it stands up its own crew rather
  // than relying on the old default starting crew.
  world.troopGroups = [{
    id: 'group_saint_ebba_1', homeWreckId: 'saint_ebba', locationId: 'saint_ebba',
    size: 30, skills: { glass: 30, prospect: 25, military: 20, ecology: 15 },
    morale: 60, task: 'idle', taskTargetId: null, changeoverDaysLeft: 0,
  }]
  const crew = world.troopGroups.find(g => g.id === 'group_saint_ebba_1')!
  crew.task = 'prospect'
  crew.taskTargetId = null // regionId falls back to crew.locationId: 'saint_ebba'
  crew.changeoverDaysLeft = 0

  rng = queuedRng([
    0.99, // revealDesertSite: above DEEP_DESERT_CHANCE, no-op
    0.0, // findRoll: comfortably under any positive chance
    0.99, // tableRoll: >= 0.95 -> 'wreck'
  ])
}

describe('runProspectDay: hidden wreck finds', () => {
  beforeEach(riggedWreckRoll)

  it('a prospecting crew discovers a hidden pledgeable place while canUseDragonfly is false', () => {
    expect(canUseDragonfly(world)).toBe(false)
    const firstHidden = world.villages.find(v => !v.discovered && v.owner === 'clans')
    expect(firstHidden).toBeDefined()

    runProspectDay(rng)

    expect(firstHidden!.discovered).toBe(true)
    expect(world.wrecks.some(s => s.villageId === firstHidden!.id)).toBe(true)
    expect(world.flags['finds.saint_ebba']).toBeUndefined() // wrecks sit outside the region cap
    expect(world.flags[DAYS_WITHOUT_WRECK_FLAG]).toBe(0)
    expect(world.events).toHaveLength(1)
    expect(world.events[0].message).toContain('wreck')
  })

  it('repeated finds discover every hidden place, clan-owned ones first', () => {
    const hiddenIds = world.villages.filter(v => !v.discovered).map(v => v.id)
    const clanCount = world.villages.filter(v => !v.discovered && v.owner === 'clans').length
    expect(hiddenIds.length).toBeGreaterThan(clanCount)
    const order: string[] = []
    for (let i = 0; i < hiddenIds.length; i++) {
      const before = new Set(world.villages.filter(v => v.discovered).map(v => v.id))
      runProspectDay(queuedRng([0.99, 0.0, 0.99]))
      order.push(...world.villages.filter(v => v.discovered && !before.has(v.id)).map(v => v.owner))
    }
    expect(world.villages.every(v => v.discovered)).toBe(true)
    expect(order.slice(0, clanCount).every(o => o === 'clans')).toBe(true)
  })
})

/** Rolls for one day: no deep-desert site, a hit, and the given table roll. */
const hitWith = (tableRoll: number) => queuedRng([0.99, 0.0, tableRoll])
const FIELD_ROLL = 0.1
const CACHE_ROLL = 0.9

describe('runProspectDay: dry spells and caches (S139)', () => {
  beforeEach(riggedWreckRoll)
  const firstHiddenClan = () => world.villages.find(v => !v.discovered && v.owner === 'clans')

  it('counts each prospecting crew-day without a wreck find', () => {
    runProspectDay(hitWith(FIELD_ROLL))
    runProspectDay(hitWith(FIELD_ROLL))
    expect(world.flags[DAYS_WITHOUT_WRECK_FLAG]).toBe(2)
    expect(world.flags['finds.saint_ebba']).toBe(2)
  })

  it('turns the next find into the first hidden clan place once the dry spell is long enough', () => {
    const target = firstHiddenClan()!
    world.flags[DAYS_WITHOUT_WRECK_FLAG] = PROSPECT_DAYS_TO_WRECK - 1
    runProspectDay(hitWith(FIELD_ROLL)) // the last dry day: still a field
    expect(target.discovered).toBe(false)
    runProspectDay(hitWith(FIELD_ROLL))
    expect(target.discovered).toBe(true)
    expect(world.flags[DAYS_WITHOUT_WRECK_FLAG]).toBe(0)
    expect(world.events[0].message).toContain('wreck')
  })

  it('still finds the due clan place in a region already closed by its find cap', () => {
    const target = firstHiddenClan()!
    world.flags['finds.saint_ebba'] = FINDS_PER_REGION
    world.flags[DAYS_WITHOUT_WRECK_FLAG] = PROSPECT_DAYS_TO_WRECK
    runProspectDay(hitWith(FIELD_ROLL))
    expect(target.discovered).toBe(true)
  })

  it('after act 1 the find table stays as rolled', () => {
    const target = firstHiddenClan()!
    world.act = 'act2'
    world.flags[DAYS_WITHOUT_WRECK_FLAG] = PROSPECT_DAYS_TO_WRECK
    runProspectDay(hitWith(FIELD_ROLL))
    expect(target.discovered).toBe(false)
  })

  it('a closed region with no wreck due yields nothing, but the day still counts', () => {
    world.flags['finds.saint_ebba'] = FINDS_PER_REGION
    runProspectDay(hitWith(FIELD_ROLL))
    expect(world.events).toHaveLength(0)
    expect(world.flags[DAYS_WITHOUT_WRECK_FLAG]).toBe(1)
  })

  it('keeps an ordinary find once no hidden clan place is left', () => {
    for (const v of world.villages) if (v.owner === 'clans') v.discovered = true
    world.flags[DAYS_WITHOUT_WRECK_FLAG] = PROSPECT_DAYS_TO_WRECK
    const fields = world.glassFields.length
    runProspectDay(hitWith(FIELD_ROLL))
    expect(world.glassFields.length).toBe(fields + 1)
  })

  it('a cache find adds the saltglass its message names', () => {
    const before = world.player.glass
    runProspectDay(hitWith(CACHE_ROLL))
    expect(world.player.glass).toBe(before + CACHE_GLASS)
    expect(world.events[0].message).toContain(`${CACHE_GLASS} saltglass`)
  })
})
