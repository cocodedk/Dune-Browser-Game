// src/game-engine/sim/sweep/actExit.test.ts
// Invariant 3's act-1 slice reads its verdict from the runs, not a constant.

import { describe, it, expect } from 'vitest'
import { invariant3ActExit, actTwoRuns, PATHFINDER } from './actExit'
import type { SweepRunSummary } from './types'
import type { ActId } from '../../acts/transitions'

const run = (agentName: string, finalAct: ActId, seed = 1) =>
  ({ agentName, finalAct, seed }) as SweepRunSummary

describe('invariant 3, act-1 slice', () => {
  it('reads as not run when the sweep has no pathfinder runs', () => {
    expect(invariant3ActExit([run('reserve', 'act1')]).status).toBe('DESCRIPTIVE')
  })

  it('is violated when every pathfinder run stays in act 1', () => {
    expect(invariant3ActExit([run(PATHFINDER, 'act1'), run(PATHFINDER, 'act1', 2)]).status).toBe('VIOLATED')
  })

  it('is violated when only half the pathfinder runs reach act 2', () => {
    expect(invariant3ActExit([run(PATHFINDER, 'act1'), run(PATHFINDER, 'act2', 2)]).status).toBe('VIOLATED')
  })

  it('holds when most pathfinder runs reach act 2, and names their seeds', () => {
    const runs = [run(PATHFINDER, 'act1'), run(PATHFINDER, 'act2', 23), run(PATHFINDER, 'act2', 24), run('reserve', 'act2', 5)]
    const verdict = invariant3ActExit(runs)
    expect(verdict.status).toBe('HOLDS')
    expect(verdict.numbers).toContain('2/3')
    expect(verdict.numbers).toContain('23')
    expect(actTwoRuns(runs).map(r => r.seed)).toEqual([23, 24])
  })
})
