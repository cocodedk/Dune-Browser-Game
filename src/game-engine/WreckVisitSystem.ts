// src/game-engine/WreckVisitSystem.ts
// Handler module: what happens to a wreck's WreckState loyalty when the
// player visits or gives a gift — as opposed to WreckSystem.ts, which owns
// the pledge chain itself. Split out so a pledge's atomic chain stays easy
// to read on its own (docs/PRD/game-completion/02-runtime-consolidation.md
// "Wrecks and loyalty").

import { world } from './GameState'
import { currentDay } from './TimeSystem'
import { pushEvent } from './EventSystem'
import { onArrival, giveGift, GIFT_PER_VISIT_CAP, GIFT_GLASS_COST } from './wreck/loyalty'
import { readLoyaltyState, writeLoyaltyState } from './wreck/loyaltyState'
import { ok, fail, type CommandOutcome } from './commands/outcome'
import type { VillageId } from '../types'

/**
 * Arrival at a wreck-kind location — TravelSystem.checkTravelArrival's
 * wreck branch. Applies loyalty.ts's authored visit rule (onArrival): reset
 * the neglect clock and the per-visit gift budget. Deliberately does NOT
 * grant a flat loyalty bump — unlike the legacy Village.loyalty +5 this
 * supersedes for wreck kinds, the authored rule grants loyalty only through
 * gifts and dialogue, never for merely showing up (loyalty.ts's own header:
 * "not a single free click").
 */
export function visitPlayerWreck(villageId: VillageId): void {
  const index = world.wrecks.findIndex(s => s.villageId === villageId)
  if (index < 0) return
  const day = currentDay()
  world.wrecks = world.wrecks.map((s, i) =>
    i === index ? writeLoyaltyState(s, onArrival(readLoyaltyState(s), day)) : s,
  )
}

export type GiftRefusal = 'not-present' | 'no-wreck' | 'gift-cap-reached' | 'insufficient-glass'

/** Why a gift at `villageId` would be refused now, or null; read-only, so the WebMCP gift tool asks first. */
export function checkGift(villageId: VillageId): GiftRefusal | null {
  if (world.player.location !== villageId) return 'not-present'
  const wreck = world.wrecks.find(s => s.villageId === villageId)
  if (!wreck) return 'no-wreck'
  if (readLoyaltyState(wreck).giftedThisVisit >= GIFT_PER_VISIT_CAP) return 'gift-cap-reached'
  if (world.player.glass < GIFT_GLASS_COST) return 'insufficient-glass'
  return null
}

/**
 * Spend glass for loyalty at the wreck the player is standing at — the
 * player-initiated command seam for wreck/loyalty.ts's giveGift (02
 * "Wrecks and loyalty": wired "as engine functions with command seams
 * where player-initiated"). Presence is required for the same reason
 * assignCrew's remote-order gate is: the per-visit gift cap only limits
 * anything if the player had to travel to spend it.
 *
 * The two refusal codes duplicate giveGift's own internal conditions so the
 * command can report which one applies — GiftResult.accepted is a single
 * boolean and cannot distinguish them itself.
 */
export function giftPlayerWreck(villageId: VillageId): CommandOutcome<'gifted', GiftRefusal> {
  const refusal = checkGift(villageId)
  if (refusal) return fail(refusal)

  const index = world.wrecks.findIndex(s => s.villageId === villageId)
  const state = readLoyaltyState(world.wrecks[index])
  const result = giveGift(state, world.player.glass)
  world.player.glass -= result.glassSpent
  world.wrecks = world.wrecks.map((s, i) =>
    i === index ? writeLoyaltyState(s, result.state) : s,
  )

  const village = world.villages.find(v => v.id === villageId)
  pushEvent(
    'wreck_pledged',
    `The clan at ${village?.name ?? villageId} accepts your gift. (+${result.loyaltyGained} trust)`,
  )
  return ok('gifted')
}
