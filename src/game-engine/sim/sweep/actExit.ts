// src/game-engine/sim/sweep/actExit.ts
// Invariant 3, act-1 slice (07-balance-playtest-and-release.md "Balance
// invariants": every required act objective is reachable through production
// commands). S131: the opening configs stop at day 22, before act 1 can end,
// so only the pathfinder config can show it. This holds while at least one
// of its runs reaches act 2 — later act-2 rule changes are proved by those runs.

import type { InvariantVerdict } from './invariants'
import type { SweepRunSummary } from './types'

/** The agent name of the one config built to leave act 1 (agents/pathfinder.ts). */
export const PATHFINDER = 'pathfinder'

/** The runs that left act 1. */
export function actTwoRuns(runs: SweepRunSummary[]): SweepRunSummary[] {
  return runs.filter(r => r.agentName === PATHFINDER && r.finalAct !== 'act1')
}

export function invariant3ActExit(runs: SweepRunSummary[]): InvariantVerdict {
  const pathfinder = runs.filter(r => r.agentName === PATHFINDER)
  const left = actTwoRuns(runs)
  const seeds = left.map(r => r.seed).join(', ') || 'none'
  return {
    id: 3,
    title: 'Act 1 can be left (some pathfinder runs reach act 2)',
    status: left.length > 0 ? 'HOLDS' : 'VIOLATED',
    numbers: `${left.length}/${pathfinder.length} pathfinder-normal runs left act 1 by day 44 (seeds: ${seeds}).`,
  }
}
