// src/game-engine/sim/agents/actTwoReach.test.ts
// SA2: the gate for act 2. The actTwo agent plays the real day loop on
// seeds 1 to 8, on easy and on normal, and act 3 must start by
// ACT_THREE_BY_DAY with no ending. An owner who reached act 2 did not know
// what to do next; this test says whether a player who does the obvious
// things (plant, harvest, pay) can finish it.
//
// Both reach tests pass since SA3 and SA4 (the market sells a bulb cache
// from act 2; raids start in act 3). Measured when they landed: every seed
// reached act 3 on day 57 on easy and days 61-63 on normal; charisma was
// met by day 36 and water was the last condition. Since SA8 the tithe
// stops growing at TITHE_CEILING; runs still end on patience later in act
// 3, where raids wear down a harvesting crew (actTwoTithe.test.ts), which
// is past this gate. If a seed goes red, the assertion message lists the
// act-2 conditions it missed.

import { describe, it, expect } from 'vitest'
import { createCampaignRunner } from '../runner'
import { runAgentCampaign } from './harness'
import { actTwoAgent } from './actTwoPolicy'
import { world } from '../../GameState'
import { maxWater } from '../../theReturn/theReturn'
import { ACT2_CHARISMA, ACT2_REGION_WATER, type EndingId } from '../../acts/transitions'
import type { Difficulty } from '../../../types'

/** The day by which act 3 must have started. */
const ACT_THREE_BY_DAY = 160
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]
const DIFFICULTIES: Difficulty[] = ['easy', 'normal']
const EXPECTED_RUNS = 16
/** Sixteen runs of up to 160 days each. */
const MATRIX_TIMEOUT_MS = 120_000

interface Run {
  difficulty: Difficulty
  seed: number
  actTwoDay: number | null
  actThreeDay: number | null
  ending: EndingId | null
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
  return {
    difficulty, seed, actTwoDay, actThreeDay, ending: result.ending,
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
    expect(all.filter(r => r.actTwoDay === null).map(r => `${r.difficulty} seed ${r.seed}`)).toEqual([])
  }, MATRIX_TIMEOUT_MS)

  it('easy: every seed starts act 3 with no ending', () => {
    expect(failures('easy'), 'runs that did not reach act 3').toEqual([])
  }, MATRIX_TIMEOUT_MS)

  it('normal: every seed starts act 3 with no ending', () => {
    expect(failures('normal'), 'runs that did not reach act 3').toEqual([])
  }, MATRIX_TIMEOUT_MS)
})
