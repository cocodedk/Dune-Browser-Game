// src/game-engine/sim/agents/actTwoTithe.test.ts
// SA8: the sim checks that sized TITHE_CEILING (tithe/titheCurve.ts), on
// normal, seeds 1 to 8. Since Saltglass SEND the built game ends when act
// 2's goals are met (acts/builtEnd.ts): the run stays in act 2, so there is
// no act-3 entry tithe and no act-3 raids.
//
// (a) A slow player, who starts planting 10 days into act 2, still meets
// act 2's goals and pays every tithe through the one in hand at the built
// end in full. Measured at a ceiling of 60 (SA8b): the goals are met on day
// 67 on every seed, with the next tithe due on day 68; the tightest
// settlement is cycle 7, 60 due against 103 in stock (seeds 1, 3, 4, 6, 7).
//
// (b) A player who keeps playing after the end card survives to day 200
// (Saltglass SKEEP). At the built end the three hidden authored fields
// (data/glassFields.ts: Rakehold, Ninefathom, Morrow; 1,440 glass) open
// (economy/builtEndFields.ts), and this player (agents/keeper.ts) puts every
// crew, the planter too, on the field with the most glass left, moving one
// only when another field holds over 1.5 times what its own has. A field's
// yield falls with what is left in it and nothing refills it, so without
// the reveal this player still loses on day 140 on seeds 1, 3, 4, 6 and 7.
// Measured with the reveal (SKEEP probe, seeds 1-30): 30 of 30 alive on
// day 200 with patience 3, the smallest stock on day 200 72 glass (seed 7). The player
// who keeps the actTwo orders (two crews harvest the same pans, one plants)
// still loses on days 117-132: fields running dry is the cause, and field
// regrowth is out of SKEEP's scope.

import { describe, it, expect } from 'vitest'
import { createCampaignRunner } from '../runner'
import { runAgentCampaign } from './harness'
import { createActTwoAgent } from './actTwoPolicy'
import { createKeeperAgent } from './keeper'
import { world } from '../../GameState'
import { builtEndReached } from '../../acts/builtEnd'
import type { Agent, SettlementRecord } from './types'
import type { EndingId } from '../../acts/transitions'

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]
const PLANT_DELAY_DAYS = 10
/** SA2's limit for meeting act 2's goals. Repeated from actTwoReach.test.ts
 * on purpose: importing from a test file would register its tests here too. */
const GOALS_BY_DAY = 160
const SURVIVE_TO_DAY = 200
/** Eight runs of up to 200 days each. */
const MATRIX_TIMEOUT_MS = 120_000

interface Run {
  seed: number
  /** The day the built game ended (BUILT_END_FLAG set), or null. */
  endDay: number | null
  /** Due day of the tithe in hand on that day. */
  endDueDay: number | null
  ending: EndingId | null
  finalDay: number
  settlements: SettlementRecord[]
  /** Glass fields still hidden when the run stopped. */
  hiddenFields: number
}

function play(agent: Agent, seed: number, throughDay: number): Run {
  let endDay: number | null = null
  let endDueDay: number | null = null
  const runner = createCampaignRunner(seed, 'normal')
  const result = runAgentCampaign(agent, seed, 'normal', {
    runner,
    throughDay,
    onStep: view => {
      if (endDay !== null || !builtEndReached(world.flags)) return
      endDay = view.day
      endDueDay = view.day + view.tithe.daysRemaining
    },
  })
  const hiddenFields = world.glassFields.filter(f => !f.discovered).length
  return { seed, endDay, endDueDay, ending: result.ending, finalDay: result.finalDay, settlements: result.settlements, hiddenFields }
}

let keepers: Run[] | null = null
/** (b)'s runs (the keeper player), shared by its two tests. */
function keeperRuns(): Run[] {
  keepers ??= SEEDS.map(seed => play(createKeeperAgent(), seed, SURVIVE_TO_DAY))
  return keepers
}

describe('SA8: the tithe ceiling, normal, seeds 1-8', () => {
  it(`a player who plants ${PLANT_DELAY_DAYS} days late meets act 2's goals, every tithe to the built end paid in full`, () => {
    const runs = SEEDS.map(seed => play(createActTwoAgent(PLANT_DELAY_DAYS), seed, GOALS_BY_DAY))
    expect(runs).toHaveLength(SEEDS.length)
    expect(runs.filter(r => r.endDay === null).map(r => `seed ${r.seed}: ${r.ending ?? 'none'}`)).toEqual([])
    const throughEnd = runs.map(r => r.settlements.filter(s => s.dueDay <= r.endDueDay!))
    // Not vacuous: the tithe in hand at the built end was settled on every seed.
    expect(runs.filter((r, i) => !throughEnd[i].some(s => s.dueDay === r.endDueDay)).map(r => r.seed)).toEqual([])
    const notFull = runs.flatMap((r, i) => throughEnd[i]
      .filter(s => s.band !== 'full')
      .map(s => `seed ${r.seed} cycle ${s.cycleIndex}: ${s.band}`))
    expect(notFull, 'tithes through the built end not paid in full').toEqual([])
  }, MATRIX_TIMEOUT_MS)

  it('a player who keeps the same orders meets act 2\'s goals on every seed', () => {
    expect(keeperRuns().filter(r => r.endDay === null).map(r => r.seed), 'runs that never met the goals').toEqual([])
  }, MATRIX_TIMEOUT_MS)

  it(`a player who keeps playing after the end card survives to day ${SURVIVE_TO_DAY}`, () => {
    // Not vacuous: the hidden fields opened on every seed.
    expect(keeperRuns().filter(r => r.hiddenFields > 0).map(r => r.seed), 'runs with fields still hidden').toEqual([])
    expect(keeperRuns().filter(r => r.ending !== null).map(r => `seed ${r.seed}: ${r.ending} on day ${r.finalDay}`)).toEqual([])
  }, MATRIX_TIMEOUT_MS)
})
