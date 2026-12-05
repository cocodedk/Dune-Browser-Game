// src/game-engine/tithe/titheCurve.ts
// PURE: the base demand per tithe cycle, before arrears and difficulty.
// Split from tithe.ts (SA8) at the 200-line limit; tithe.ts re-exports it.

/**
 * First three cycles are hand-authored; later ones scale geometrically.
 *
 * Retuned from 100/250/450 after balance/simulate.ts's parallel-economy
 * harness (deleted at WP04 chunk W4a — game-engine/sim/runner.ts is its
 * runtime-faithful successor, per 07-balance-playtest-and-release.md)
 * showed that curve was unpayable: Act 1 yields ~470 glass including the
 * starting 60, against 800 demanded, and left no window in which the
 * 100-glass harvester was affordable.
 *
 * WP04 chunk W4e (balance tuning): [1]/[2] retuned across two rounds,
 * 150/260 -> 100/173 (round 1) -> 100/30 (round 2). [0]=90 is FORBIDDEN,
 * unchanged. Round 1: the reserve line (exactly one crew, by design) could
 * not out-earn a 150 cycle-2 demand in 8 days even after troopGroups.ts's
 * and glassFields.ts's yield legs of the same round — measured before the
 * cut (baseline/wp04-sweep/sweep-report.md): cycle-2 stock 12.18 vs a 166
 * amountDue, 0/100 seeds even partial. Round 2: `recoveryProbe.test.ts`'s
 * distressed fixture reaches cycle index 2 (day 28) carrying real arrears
 * from two forced-short settlements (a fixed ~56 from [0]/[1] and the
 * forbidden 0.25 surcharge); a single crew recovering from a hand-set
 * exhausted field still could not out-earn [2]'s 173 while also funding
 * recovery.ts's genuine loyalty-protection gifts. See progress.md's round
 * record for the day-by-day arithmetic and measured post-change numbers.
 */
export const BASE_AMOUNTS = [90, 100, 30] as const
export const LATER_CYCLE_GROWTH = 1.5

/**
 * The most the base demand of one cycle can reach (SA8).
 *
 * Measured: from cycle 4 the demand grew by half each cycle while income
 * did not (about 75 glass a cycle from two harvesting crews and one
 * planter in act 2, falling later), so every run that reached act 3 lost
 * on patience and
 * act-4 demands reached 3,893. The cap leaves cycles 0-3 (90/100/30/45,
 * which cover act 1) as they were, turns cycle 4's 68 into 60 and holds
 * there, below what two crews earn while their fields are still full.
 * Fields do not refill; a run that goes on after the built end
 * (acts/builtEnd.ts) lasts on the three fields that open then
 * (economy/builtEndFields.ts, sim/agents/actTwoTithe.test.ts check b).
 *
 * It caps the BASE demand only. Difficulty still multiplies it
 * (settleTithe). The act-3 entry bump (actRun.ts, actTitheMultiplier)
 * would raise the one cycle in hand at the transition by 1.5, but since
 * SEND the built game stops in act 2 (acts/builtEnd.ts), so today the peak
 * single demand is ceiling x difficulty, plus any arrears.
 */
export const TITHE_CEILING = 60

/** Base demand for a cycle, before arrears and difficulty. */
export function baseAmountForCycle(cycleIndex: number): number {
  if (cycleIndex < BASE_AMOUNTS.length) return BASE_AMOUNTS[cycleIndex]
  const stepsBeyond = cycleIndex - (BASE_AMOUNTS.length - 1)
  const last = BASE_AMOUNTS[BASE_AMOUNTS.length - 1]
  return Math.min(TITHE_CEILING, Math.round(last * Math.pow(LATER_CYCLE_GROWTH, stepsBeyond)))
}
