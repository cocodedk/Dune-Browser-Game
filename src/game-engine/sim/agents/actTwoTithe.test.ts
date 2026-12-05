// src/game-engine/sim/agents/actTwoTithe.test.ts
// SA8: the sim checks that sized TITHE_CEILING (tithe/titheCurve.ts), on
// normal, seeds 1 to 8.
//
// (a) A slow player, who starts planting 10 days into act 2, still finishes
// act 2 and pays every tithe through the act-3 entry tithe in full. Measured at a ceiling of
// 60: act 3 starts on day 67 on every seed; the tightest settlement is the
// act-3 entry tithe (60 x 1.5 = 90 due against 99 in stock, seeds 1, 3, 4,
// 6, 7). Without the cap cycle 6 (152) was only part paid.
//
// (b) A three-crew player who has finished act 2 and keeps the same orders
// (two crews harvest, one plants) survives to day 200. This does not hold,
// and no ceiling of 45 or more (cycle 3 is 45) passes. Two causes, both
// measured: in act 3 the raids, every 4 days and stronger each day, fall on
// the least defended pledged wreck and wear one harvesting crew from 40
// hands down to 1 within about 3 cycles; and a full crew's yield keeps
// falling (seed 1: about 16.5 glass a day in act 1, 9.5 late in act 2,
// 3.3 by day 99), so the crew left earns about 20 to 30 glass a cycle.
// Loss on patience on day 100 on every seed at the chosen 60; at 45
// (seeds 1, 2 and 8 only) on days 116 to 124.
// It is carried as it.fails until act-3 defence or income changes.

import { describe, it, expect } from 'vitest'
import { createCampaignRunner } from '../runner'
import { runAgentCampaign } from './harness'
import { actTwoAgent, createActTwoAgent } from './actTwoPolicy'
import type { Agent } from './types'
import type { EndingId } from '../../acts/transitions'
import type { SettlementRecord } from './types'

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]
const PLANT_DELAY_DAYS = 10
/** SA2's limit for starting act 3. Repeated from actTwoReach.test.ts on
 * purpose: importing from a test file would register its tests here too. */
const ACT_THREE_BY_DAY = 160
const SURVIVE_TO_DAY = 200
/** Eight runs of up to 200 days each. */
const MATRIX_TIMEOUT_MS = 120_000

/** The actTwo agent's act-2 orders kept from act 3 on: it is handed act 3
 * as act 2, so the planter keeps planting and the other crews harvest. */
const keepsActTwoOrders: Agent = {
  name: 'keepsActTwoOrders',
  decide: view => actTwoAgent.decide(view.act === 'act1' ? view : { ...view, act: 'act2' }),
}

interface Run {
  seed: number
  actThreeDay: number | null
  /** Due day of the tithe in hand when act 3 starts (the one the entry bump raises). */
  entryDueDay: number | null
  ending: EndingId | null
  finalDay: number
  settlements: SettlementRecord[]
}

function play(agent: Agent, seed: number, throughDay: number): Run {
  let actThreeDay: number | null = null
  let entryDueDay: number | null = null
  const runner = createCampaignRunner(seed, 'normal')
  const result = runAgentCampaign(agent, seed, 'normal', {
    runner,
    throughDay,
    onStep: view => {
      if (view.act !== 'act3' || actThreeDay !== null) return
      actThreeDay = view.day
      entryDueDay = view.day + view.tithe.daysRemaining
    },
  })
  return { seed, actThreeDay, entryDueDay, ending: result.ending, finalDay: result.finalDay, settlements: result.settlements }
}

describe('SA8: the tithe ceiling, normal, seeds 1-8', () => {
  it(`a player who plants ${PLANT_DELAY_DAYS} days late finishes act 2, every tithe to act 3's first paid in full`, () => {
    const runs = SEEDS.map(seed => play(createActTwoAgent(PLANT_DELAY_DAYS), seed, ACT_THREE_BY_DAY))
    expect(runs).toHaveLength(SEEDS.length)
    expect(runs.filter(r => r.actThreeDay === null).map(r => `seed ${r.seed}: ${r.ending ?? 'none'}`)).toEqual([])
    const throughEntry = runs.map(r => r.settlements.filter(s => s.dueDay <= r.entryDueDay!))
    // Not vacuous: the act-3 entry tithe itself was settled on every seed.
    expect(runs.filter((r, i) => !throughEntry[i].some(s => s.dueDay === r.entryDueDay)).map(r => r.seed)).toEqual([])
    const notFull = runs.flatMap((r, i) => throughEntry[i]
      .filter(s => s.band !== 'full')
      .map(s => `seed ${r.seed} cycle ${s.cycleIndex}: ${s.band}`))
    expect(notFull, 'tithes through the act-3 entry tithe not paid in full').toEqual([])
  }, MATRIX_TIMEOUT_MS)

  it.fails(`a three-crew player who keeps two crews harvesting survives to day ${SURVIVE_TO_DAY}`, () => {
    const runs = SEEDS.map(seed => play(keepsActTwoOrders, seed, SURVIVE_TO_DAY))
    expect(runs.filter(r => r.actThreeDay === null).map(r => r.seed), 'runs that never finished act 2').toEqual([])
    expect(runs.filter(r => r.ending !== null).map(r => `seed ${r.seed}: ${r.ending} on day ${r.finalDay}`)).toEqual([])
  }, MATRIX_TIMEOUT_MS)
})
