// src/game-engine/sim/sweep/actExit.ts
// Invariant 3, act-1 slice (07-balance-playtest-and-release.md "Balance
// invariants": every required act objective is reachable through production
// commands). S131: the opening configs stop at day 22, before act 1 can end,
// so only the pathfinder config can show it. This holds while at least one
// of its runs reaches act 2 — later act-2 rule changes are proved by those runs.
// S139: it now holds only while most of them do (ACT_EXIT_MAJORITY).

import type { InvariantVerdict } from './invariants'
import type { SweepRunSummary } from './types'
import { CAMPAIGN_THROUGH_DAY } from './runOne'

/** The agent name of the one config built to leave act 1 (agents/pathfinder.ts). */
export const PATHFINDER = 'pathfinder'

/** Share of pathfinder runs that must leave act 1 (S139: most of them). */
export const ACT_EXIT_MAJORITY = 0.5

const TITLE = 'Act 1 can be left (most pathfinder runs reach act 2)'

/** The runs that left act 1. */
export function actTwoRuns(runs: SweepRunSummary[]): SweepRunSummary[] {
  return runs.filter(r => r.agentName === PATHFINDER && r.finalAct !== 'act1')
}

export function invariant3ActExit(runs: SweepRunSummary[]): InvariantVerdict {
  const pathfinder = runs.filter(r => r.agentName === PATHFINDER)
  const left = actTwoRuns(runs)
  if (pathfinder.length === 0) {
    // A profiling slice without the pathfinder config has not audited this.
    return { id: 3, title: TITLE, status: 'DESCRIPTIVE', numbers: 'pathfinder-normal not in this run.' }
  }
  const seeds = left.map(r => r.seed).join(', ') || 'none'
  return {
    id: 3,
    title: TITLE,
    status: left.length > pathfinder.length * ACT_EXIT_MAJORITY ? 'HOLDS' : 'VIOLATED',
    numbers: `${left.length}/${pathfinder.length} pathfinder-normal runs left act 1 by day ${CAMPAIGN_THROUGH_DAY} (seeds: ${seeds}).`,
  }
}
