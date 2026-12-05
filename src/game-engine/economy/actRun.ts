// src/game-engine/economy/actRun.ts
// Act transitions and endings.

/**
 * Average loyalty across pledged wrecks, read from WreckState — the sole
 * loyalty authority for wreck-kind locations (docs/PRD/game-completion/
 * 02-runtime-consolidation.md "Wrecks and loyalty"). Village/Location no
 * longer answers for this; the village lookup this replaced is gone.
 *
 * A wreck predating this chunk's `loyalty` field (an old save, or a test
 * fixture outside its scope — see wreck/types.ts's WreckState doc) reads
 * as 0 rather than throwing or producing NaN: no in-memory migration
 * adapter is needed for this value, a documented default suffices.
 */
export function averagePledgedWreckLoyalty(wrecks: readonly WreckState[]): number {
  const loyalties = wrecks
    .filter(s => s.pledgedToPlayer)
    .map(s => s.loyalty ?? 0)
  return loyalties.length
    ? loyalties.reduce((a, b) => a + b, 0) / loyalties.length
    : 0
}

/** Build the act machine's view of the world from live state. */
function actView(): ActWorldView {
  const pledged = world.wrecks.filter(s => s.pledgedToPlayer)

  return {
    act: world.act,
    tithesPaid: tithesPaidInFull(world.flags),
    pledgedCount: pledged.length,
    charisma: world.charisma,
    patience: world.tithe.patience,
    maxRegionWater: maxWater(world.returnState),
    fortsDestroyed: destroyedCount(world.forts),
    capitalFortDestroyed: capitalDestroyed(world.forts),
    palaceHeld: true,
    greenRegions: greenRegionCount(world.returnState),
    averagePledgedLoyalty: averagePledgedWreckLoyalty(world.wrecks),
    countdownExpired: false,
  }
}

import { world } from '../GameState'
import { currentDay } from '../TimeSystem'
import { pushEvent } from '../EventSystem'
import { evaluateEnding, evaluateActTransition, actTitheMultiplier, actNumber } from '../acts/transitions'
import { onActTransition } from '../tithe/tithe'
import { tithesPaidInFull } from '../tithe/settlement'
import type { ActWorldView, EndingId } from '../acts/transitions'
import type { WreckState } from '../wreck/types'
import { greenRegionCount, maxWater } from '../theReturn/theReturn'
import { destroyedCount, capitalDestroyed } from '../acts/endgame'
import { LAST_BUILT_ACT, BUILT_END_FLAG, BUILT_END_REACHED, builtEndReached } from '../acts/builtEnd'
import { revealHiddenFields } from './builtEndFields'

/** The event the day runner logs once when the built game ends (Saltglass SEND). */
export const BUILT_END_MESSAGE = 'You have finished act 2, the last act built so far.'

/**
 * The single ending-authority function (docs/PRD/game-completion/
 * progress.md Round 7: "the settlement-assigns-loss rule gets ONE shared
 * ending-authority function"). Called from BOTH the day runner's step 8
 * (via runActCheck below) and commands/settleCommand.ts, so "if settlement
 * reduces patience to zero, the settlement command assigns the economic
 * loss ending before simulation can resume" (02 "Tribute") reuses the exact
 * same rule the day boundary does rather than a second copy of it.
 *
 * Guards on `world.ending !== null` — the WP01 audit residue fix: the
 * freeze authority is `world.ending` (02 "Campaign status": "a non-null
 * ending freezes simulation"), not the derived `goalAchieved` shadow this
 * guard used to key on.
 */
export function evaluateEndingAuthority(): boolean {
  if (world.ending !== null) return false

  const ending = evaluateEnding(actView())
  if (!ending) return false

  world.goalAchieved = true
  world.ending = ending
  pushEvent('poc_goal_achieved', endingMessage(ending))
  return true
}

/**
 * Day-boundary act check (step 8). Ending evaluation is the shared function
 * above; act advancement (escalating the tithe, clearing the once-per-act
 * patience allowance) stays day-boundary-only — it is not called from the
 * settle command, so a mid-cycle full payment that completes act 1's exit
 * condition advances at the NEXT day's step 8, not at settlement time.
 */
export function runActCheck(): void {
  evaluateEndingAuthority()
  if (world.ending !== null) return

  const nextAct = evaluateActTransition(actView())
  // Saltglass SEND: acts past LAST_BUILT_ACT have no content yet, so the
  // run stays in it and marks the end once (the goals stay met every day).
  if (nextAct && world.act === LAST_BUILT_ACT) {
    if (!builtEndReached(world.flags)) {
      world.flags[BUILT_END_FLAG] = BUILT_END_REACHED
      pushEvent('poc_goal_achieved', BUILT_END_MESSAGE)
      // SKEEP: "keep playing" needs glass to cut, so the hidden fields open.
      revealHiddenFields()
    }
    return
  }
  if (nextAct) {
    world.act = nextAct
    // Mirrored as a number because dialogue gates compare numerically; see
    // actNumber. Written beside world.act so the two cannot fall out of step.
    world.flags['act'] = actNumber(nextAct)
    world.flags['act.startedDay'] = currentDay()
    world.tithe = onActTransition(world.tithe)
    world.tithe = {
      ...world.tithe,
      amount: Math.round(world.tithe.amount * actTitheMultiplier(nextAct)),
    }
    pushEvent('poc_goal_achieved', `The story turns: chapter ${actNumber(nextAct)} begins.`)
  }
}

function endingMessage(ending: EndingId): string {
  switch (ending) {
    case 'loss_patience':
      return 'The Company recalls you. The concession is taken from your house.'
    case 'loss_palace':
      return 'Your house seat is lost. Your hold on the concession ends here.'
    case 'loss_abandoned':
      return 'The last wreck clan turns from you. You rule nothing but salt.'
    case 'win_military':
      return 'The Malvane capital falls. The concession is yours.'
    case 'win_ecology':
      return 'Water returns to the Deeps, and the clans stand free.'
  }
}
