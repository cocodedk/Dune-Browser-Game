// src/game-engine/sim/agents/actTwoReach.test.ts
// SA2: the gate for act 2. The actTwo agent plays the real day loop on
// seeds 1 to 8, on easy and on normal, and act 2's goals must be met by
// GOALS_BY_DAY with no ending. Since Saltglass SEND the built game ends
// there: the day runner sets BUILT_END_FLAG and stays in act 2, so this
// checks the flag and the goals, not act 3. An owner who reached act 2
// did not know what to do next; this test says whether a player who does
// the obvious things (plant, harvest, pay) can finish it.
//
// Both reach tests pass since SA3 and SA4 (the market sells a bulb cache
// from act 2; raids start in act 3). Measured when they landed: every seed
// met the goals on day 57 on easy and days 61-63 on normal; charisma was
// met by day 36 and water was the last condition. Since SA8 the tithe
// stops growing at TITHE_CEILING (tithe/titheCurve.ts); whether a run
// survives past the goals is actTwoTithe.test.ts's check, not this gate.
// If a seed goes red, the assertion message lists the act-2 conditions it
// missed.

import { describe, it, expect } from 'vitest'
import { createCampaignRunner } from '../runner'
import { runAgentCampaign } from './harness'
import { actTwoAgent } from './actTwoPolicy'
import { world } from '../../GameState'
import { maxWater } from '../../theReturn/theReturn'
import { ACT2_CHARISMA, ACT2_REGION_WATER, type EndingId } from '../../acts/transitions'
import { builtEndReached } from '../../acts/builtEnd'
import type { Difficulty } from '../../../types'

/** The day by which act 2's goals must be met. */
const GOALS_BY_DAY = 160
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]
const DIFFICULTIES: Difficulty[] = ['easy', 'normal']
const EXPECTED_RUNS = 16
/** Sixteen runs of up to 160 days each. */
const MATRIX_TIMEOUT_MS = 120_000

interface Run {
  difficulty: Difficulty
  seed: number
  actTwoDay: number | null
  /** The day the built game ended (BUILT_END_FLAG set), or null. */
  endDay: number | null
  /** The act on that day, or at the end of the run without it. */
  act: string
  /** The act when the run stopped: the stop must hold every later day too. */
  finalAct: string
  ending: EndingId | null
  water: number
  charisma: number
}

function play(difficulty: Difficulty, seed: number): Run {
  let actTwoDay: number | null = null
  let reached: Pick<Run, 'endDay' | 'act' | 'water' | 'charisma'> | null = null
  const runner = createCampaignRunner(seed, difficulty)
  const result = runAgentCampaign(actTwoAgent, seed, difficulty, {
    runner,
    throughDay: GOALS_BY_DAY,
    // onStep only runs while there is no ending, so a flag seen here was
    // set with none. Values are read on that day: a later ending is past
    // this gate, and the run's end values drift.
    onStep: view => {
      if (view.act === 'act2') actTwoDay ??= view.day
      if (!reached && builtEndReached(world.flags)) {
        reached = { endDay: view.day, act: world.act, water: maxWater(world.returnState), charisma: world.charisma }
      }
    },
  })
  // Read now: the next createCampaignRunner re-points the world singleton.
  const last = { endDay: null, act: world.act, water: maxWater(world.returnState), charisma: world.charisma }
  return { difficulty, seed, actTwoDay, ending: result.ending, finalAct: world.act, ...(reached ?? last) }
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
    .filter(r => r.endDay === null || r.endDay > GOALS_BY_DAY || r.act !== 'act2' || r.finalAct !== 'act2' || unmet(r).length > 0)
    .map(r => `seed ${r.seed}: ending ${r.ending ?? 'none'}, act ${r.act} then ${r.finalAct}, unmet ${unmet(r).join(', ') || 'none'}`)
}

describe(`actTwo agent meets act 2's goals by day ${GOALS_BY_DAY}`, () => {
  it('plays every seed on both difficulties into act 2', () => {
    const all = runs()
    expect(all).toHaveLength(EXPECTED_RUNS)
    expect(all.filter(r => r.actTwoDay === null).map(r => `${r.difficulty} seed ${r.seed}`)).toEqual([])
  }, MATRIX_TIMEOUT_MS)

  it('easy: every seed meets the goals and ends the built game in act 2', () => {
    expect(failures('easy'), 'runs that did not end the built game in act 2').toEqual([])
  }, MATRIX_TIMEOUT_MS)

  it('normal: every seed meets the goals and ends the built game in act 2', () => {
    expect(failures('normal'), 'runs that did not end the built game in act 2').toEqual([])
  }, MATRIX_TIMEOUT_MS)
})
