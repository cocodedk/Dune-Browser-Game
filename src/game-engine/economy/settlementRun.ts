// src/game-engine/economy/settlementRun.ts
// Shared settlement-application mutation — the one place a tribute payment
// actually lands on `world`, called from BOTH the manual settle command
// (commands/settleCommand.ts) and day-runner auto-shipment
// (EconomySystem.ts's runTributeCheck), so a completed settlement behaves
// identically regardless of which path triggered it.
//
// Carries forward every side effect the retired EconomySystem.runTitheCheck
// used to apply in one place (docs/PRD/game-completion/progress.md Round 7:
// "runTitheCheck's auto-settle dies") — the flags mirror actView() reads for
// act-transition eligibility, the full-band charisma award, and the three
// band events — plus unlocking auto-shipment on the first completed
// settlement of any band (02-runtime-consolidation.md "Tribute").

import { world } from '../GameState'
import { pushEvent } from '../EventSystem'
import { getDifficultyConfig } from '../difficulty'
import { CHARISMA_PER_TITHE } from '../wreck/loyalty'
import { settleTithe } from '../tithe/tithe'
import type { PaymentOutcome } from '../tithe/tithe'
import { AUTO_SHIP_UNLOCKED_FLAG } from '../tithe/settlement'

/** Apply a settlement payment of `paid` glass against `world.tithe`. */
export function applySettlement(paid: number): PaymentOutcome {
  const config = getDifficultyConfig(world.difficulty)
  const outcome = settleTithe(world.tithe, paid, config.titheMultiplier)
  world.player.glass -= outcome.paid
  world.tithe = outcome.tithe

  world.flags['tithe.cycle'] = outcome.tithe.cycleIndex
  world.flags['tithe.patience'] = outcome.tithe.patience
  world.flags['tithe.arrears'] = outcome.tithe.arrears
  if (!world.flags[AUTO_SHIP_UNLOCKED_FLAG]) world.flags[AUTO_SHIP_UNLOCKED_FLAG] = 1

  if (outcome.band === 'full') {
    const paidCount = typeof world.flags['tithe.paidInFull'] === 'number'
      ? (world.flags['tithe.paidInFull'] as number) : 0
    world.flags['tithe.paidInFull'] = paidCount + 1
    world.charisma += CHARISMA_PER_TITHE
    pushEvent('tribute_refused', `Tithe paid in full: ${outcome.paid.toFixed(0)} saltglass.`)
  } else if (outcome.band === 'partial') {
    pushEvent(
      'tribute_refused',
      `Tithe short by ${outcome.shortfall.toFixed(0)} saltglass. The rest is carried over, with interest.`,
    )
  } else {
    pushEvent(
      'tribute_refused',
      `The Company is not paid. Patience ${outcome.tithe.patience} of 3 remains.`,
    )
  }

  return outcome
}
