// src/game-engine/sim/agents/actTwoReach.test.ts
// SA2: the gate for act 2. The actTwo agent plays the real day loop on
// seeds 1 to 8, on easy and on normal, and act 3 must start by
// ACT_THREE_BY_DAY with no ending. An owner who reached act 2 did not know
// what to do next; this test says whether a player who does the obvious
// things (drill, arm, plant, pay) can finish it.
//
// Both reach tests are it.fails today, on purpose: water never rises
// because nothing sells a bulb cache, and raids cannot be won on normal.
// SA3 and SA4 fix those; the slice that makes a difficulty pass flips its
// it.fails to it. To read which act-2 condition each seed still misses,
// flip one locally: the assertion message lists them per seed.
//
// Measured on seeds 1-2 when SA2 landed, with a bulb cache sold for 60
// and raids weakened by hand (not committed): easy reached act 3 on days
// 74-81 only once raids were too weak to break an undrilled crew. Two
// more risks showed up. The tithe grows by half each act-2 cycle and
// outruns income by about day 76-92 even with no drilling, so every run
// ends on patience. On normal, glass never covered a bulb cache plus the
// tithe due. And raids always fall on the harvesting crew's wreck, since
// that crew never drills. If SA3 and SA4 land and a seed is still red,
// look at those first.

import { describe, it, expect } from 'vitest'
import { createCampaignRunner } from '../runner'
import { runAgentCampaign } from './harness'
import { actTwoAgent } from './actTwoPolicy'
import { world } from '../../GameState'
import { maxWater } from '../../theReturn/theReturn'
import { ENGINE_WRITTEN_FLAGS } from '../../dialogue/engineFlags'
import { ACT2_CHARISMA, ACT2_RAIDS_REPELLED, ACT2_REGION_WATER, type EndingId } from '../../acts/transitions'
import type { Difficulty } from '../../../types'

/** The day by which act 3 must have started. */
const ACT_THREE_BY_DAY = 160
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]
const DIFFICULTIES: Difficulty[] = ['easy', 'normal']
const EXPECTED_RUNS = 16
/** Sixteen runs of up to 160 days each. */
const MATRIX_TIMEOUT_MS = 120_000
const RAIDS_FLAG = 'raids.repelled'

interface Run {
  difficulty: Difficulty
  seed: number
  actTwoDay: number | null
  actThreeDay: number | null
  ending: EndingId | null
  raids: number
  water: number
  charisma: number
}

function play(difficulty: Difficulty, seed: number): Run {
  let actTwoDay: number | null = null
  let actThreeDay: number | null = null
  const runner = createCampaignRunner(seed, difficulty)
  const result = runAgentCampaign(actTwoAgent, seed, difficulty, {
    runner,
    throughDay: ACT_THREE_BY_DAY,
    // onStep only runs while there is no ending, so act 3 seen here started
    // with none. An ending later in act 3 is past this gate.
    onStep: view => {
      if (view.act === 'act2') actTwoDay ??= view.day
      if (view.act === 'act3') actThreeDay ??= view.day
    },
  })
  // Read now: the next createCampaignRunner re-points the world singleton.
  const raids = world.flags[RAIDS_FLAG]
  return {
    difficulty, seed, actTwoDay, actThreeDay, ending: result.ending,
    raids: typeof raids === 'number' ? raids : 0,
    water: maxWater(world.returnState),
    charisma: world.charisma,
  }
}

let matrix: Run[] | null = null
function runs(): Run[] {
  matrix ??= DIFFICULTIES.flatMap(d => SEEDS.map(s => play(d, s)))
  return matrix
}

/** The act-2 conditions (acts/transitions.ts) a run still missed when it stopped. */
function unmet(run: Run): string[] {
  const misses: string[] = []
  if (run.raids < ACT2_RAIDS_REPELLED) misses.push(`raids repelled ${run.raids}/${ACT2_RAIDS_REPELLED}`)
  if (run.water < ACT2_REGION_WATER) misses.push(`water ${run.water.toFixed(1)}/${ACT2_REGION_WATER}`)
  if (run.charisma < ACT2_CHARISMA) misses.push(`charisma ${run.charisma}/${ACT2_CHARISMA}`)
  return misses
}

function failures(difficulty: Difficulty): string[] {
  return runs()
    .filter(r => r.difficulty === difficulty)
    .filter(r => r.actThreeDay === null || r.actThreeDay > ACT_THREE_BY_DAY)
    .map(r => `seed ${r.seed}: ending ${r.ending ?? 'none'}, unmet ${unmet(r).join(', ') || 'none'}`)
}

describe(`actTwo agent reaches act 3 by day ${ACT_THREE_BY_DAY}`, () => {
  it('plays every seed on both difficulties into act 2', () => {
    const all = runs()
    expect(all).toHaveLength(EXPECTED_RUNS)
    // The raid count is read by key: a renamed flag would read 0 forever.
    expect(Object.keys(ENGINE_WRITTEN_FLAGS)).toContain(RAIDS_FLAG)
    expect(all.filter(r => r.actTwoDay === null).map(r => `${r.difficulty} seed ${r.seed}`)).toEqual([])
  }, MATRIX_TIMEOUT_MS)

  // Red until SA3 (a bulb cache to buy) and SA4 (raids that can be won) land.
  it.fails('easy: every seed starts act 3 with no ending', () => {
    expect(failures('easy'), 'runs that did not reach act 3').toEqual([])
  }, MATRIX_TIMEOUT_MS)

  it.fails('normal: every seed starts act 3 with no ending', () => {
    expect(failures('normal'), 'runs that did not reach act 3').toEqual([])
  }, MATRIX_TIMEOUT_MS)
})
