// src/game-engine/economy/prospectRun.test.ts
//
// Focused on the sietch-find outcome (S36): a hidden village can always be
// found by prospecting, with no Dragonfly and no prescience. runProspectDay now takes an injected
// RngService (docs/PRD/game-completion/02-runtime-consolidation.md
// "Randomness") instead of calling Math.random() directly, so rolls are
// rigged with a fake service that returns a fixed queue of values rather
// than a Math.random spy.

import { describe, it, expect, beforeEach } from 'vitest'
import { runProspectDay } from './prospectRun'
import { world, setWorld, createInitialState } from '../GameState'
import { canUseDragonfly } from '../dragonfly/canUseDragonfly'
import type { RngService } from '../rng/rng'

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
 * crew's own roll. tableRoll >= 0.95 lands on the 'sietch' outcome.
 */
let rng: RngService

function riggedSietchRoll(): void {
  setWorld(createInitialState())
  // The canonical opening starts with no operational crew (00-index.md
  // "Opening state"; 02-runtime-consolidation.md "Crew lifecycle") — a new
  // campaign has none before the first pledge. This is a prospecting-mechanics
  // fixture, not an opening-state one, so it stands up its own crew rather
  // than relying on the old default starting crew.
  world.troopGroups = [{
    id: 'group_saint_ebba_1', homeSietchId: 'saint_ebba', locationId: 'saint_ebba',
    size: 30, skills: { spice: 30, prospect: 25, military: 20, ecology: 15 },
    morale: 60, task: 'idle', taskTargetId: null, changeoverDaysLeft: 0,
  }]
  const crew = world.troopGroups.find(g => g.id === 'group_saint_ebba_1')!
  crew.task = 'prospect'
  crew.taskTargetId = null // regionId falls back to crew.locationId: 'saint_ebba'
  crew.changeoverDaysLeft = 0

  rng = queuedRng([
    0.99, // revealDesertSite: above DEEP_DESERT_CHANCE, no-op
    0.0, // findRoll: comfortably under any positive chance
    0.99, // tableRoll: >= 0.95 -> 'sietch'
  ])
}

describe('runProspectDay: hidden sietch finds', () => {
  beforeEach(riggedSietchRoll)

  it('a prospecting crew discovers a hidden pledgeable place while canUseDragonfly is false', () => {
    expect(canUseDragonfly(world)).toBe(false)
    expect(world.player.prescience).toBe(0)
    const firstHidden = world.villages.find(v => !v.discovered && v.owner === 'clans')
    expect(firstHidden).toBeDefined()

    runProspectDay(rng)

    expect(firstHidden!.discovered).toBe(true)
    expect(world.sietches.some(s => s.villageId === firstHidden!.id)).toBe(true)
    expect(world.flags['finds.saint_ebba']).toBe(1)
    expect(world.events).toHaveLength(1)
    expect(world.events[0].message).toContain('sietch')
  })

  it('repeated finds discover every hidden place, clan-owned ones first', () => {
    const hiddenIds = world.villages.filter(v => !v.discovered).map(v => v.id)
    const clanCount = world.villages.filter(v => !v.discovered && v.owner === 'clans').length
    expect(hiddenIds.length).toBeGreaterThan(clanCount)
    const order: string[] = []
    for (let i = 0; i < hiddenIds.length; i++) {
      world.flags['finds.saint_ebba'] = 0 // past the region's find cap; this test is about reveal order
      const before = new Set(world.villages.filter(v => v.discovered).map(v => v.id))
      runProspectDay(queuedRng([0.99, 0.0, 0.99]))
      order.push(...world.villages.filter(v => v.discovered && !before.has(v.id)).map(v => v.owner))
    }
    expect(world.villages.every(v => v.discovered)).toBe(true)
    expect(order.slice(0, clanCount).every(o => o === 'clans')).toBe(true)
  })
})
