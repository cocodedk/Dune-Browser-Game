// src/game-engine/economy/wreckLoyaltyRun.ts
// Day-boundary wreck loyalty neglect — docs/PRD/game-completion/
// 02-runtime-consolidation.md "Day-boundary order" step 7 ("update loyalty
// neglect"). dayRunner.ts named this system as not yet authored; this is
// it, and the sole production caller of wreck/loyalty.ts's decayLoyalty.
//
// Loyalty is deliberately reversible (loyalty.ts's own header): a pledged
// wreck left unvisited for NEGLECT_DAYS releases its pledge, which is what
// makes `loss_abandoned` (every wreck un-pledged) reachable in play rather
// than only in theory.

import { world } from '../GameState'
import { currentDay } from '../TimeSystem'
import { pushEvent } from '../EventSystem'
import { decayLoyalty } from '../wreck/loyalty'
import { readLoyaltyState, writeLoyaltyState } from '../wreck/loyaltyState'

/**
 * No difficulty lever is authored for wreck neglect specifically —
 * DifficultyConfig's `reputationDecayMultiplier` scales faction reputation,
 * a different system entirely, and reusing it here would silently couple
 * two unrelated balance dials. Every difficulty decays loyalty at the same
 * rate until one is authored.
 */
const DECAY_MULTIPLIER = 1

export function runWreckLoyaltyDay(): void {
  const day = currentDay()
  const releasedNames: string[] = []

  world.wrecks = world.wrecks.map((wreck) => {
    const result = decayLoyalty(readLoyaltyState(wreck), day, DECAY_MULTIPLIER)
    if (result.unpledged) {
      const village = world.villages.find(v => v.id === wreck.villageId)
      releasedNames.push(village?.name ?? wreck.villageId)
    }
    return writeLoyaltyState(wreck, result.state)
  })

  if (releasedNames.length > 0) {
    const released = releasedNames.length === 1
      ? `The clan at ${releasedNames[0]} takes back its pledge.`
      : `The clans at ${releasedNames.join(', ')} take back their pledges.`
    pushEvent('wreck_pledged', `${released} You left them alone too long.`)
  }
}
