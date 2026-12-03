// src/game-engine/economy/marketOps.ts
// Buying equipment from the smugglers.
//
// Issuing bought equipment to a crew is commands/issueEquipmentCommand.ts
// now — that command needs a CommandOutcome refusal for "no crew selected"
// (02 "Equipment"), which this file's old bare `issueEquipment(id, groupId)`
// had no way to report; see troops/equipment.ts's checkIssue.

import { world } from '../GameState'
import { pushEvent } from '../EventSystem'
import { checkPurchase, purchaseRefusalMessage, type MarketContext, type PurchaseCheck } from '../market/market'
import type { EquipmentKind } from '../troops/types'

const STANDING_FLAG = 'smuggler.standing'
const DEN_KIND = 'smuggler_den'

/** The market's gate inputs from the live world: glass, smuggler standing, act. */
export function marketContext(): MarketContext {
  const raw = world.flags[STANDING_FLAG]
  return { glass: world.player.glass, standing: typeof raw === 'number' ? raw : 0, act: world.act }
}

/**
 * The read-only check a purchase runs: presence at the den first, then the
 * market's own rules. buyEquipment and the WebMCP trade tool both ask it.
 */
export function checkBuy(kind: EquipmentKind): PurchaseCheck {
  // Presence is the command's own precondition, not the panel's. The market
  // renders only at the den (acts/openingDisclosure.ts), but a bus dispatch
  // does not go through the panel — and buying a skiff from the far
  // side of the planet was legal until this check existed.
  const here = world.villages.find(v => v.id === world.player.location)
  if (here?.kind !== DEN_KIND) return { ok: false, reason: 'not-at-market' }
  return checkPurchase(kind, marketContext())
}

/**
 * Buy from the smuggler. Guards live in market/market.ts.
 *
 * `act: world.act` is what actually gates tier-3 stock now — this used to
 * pass a hardcoded `tier3Unlocked: false`, so no purchase could ever reach
 * act3's gate regardless of the campaign's real act (02 "Market": the act
 * gate was unwired). `standing` was already a live datum
 * (world.flags['smuggler.standing'], incremented below on every purchase;
 * see dialogue/engineFlags.ts's registry) — not deferred, just now actually
 * read by the query it was always meant to feed.
 */
export function buyEquipment(kind: EquipmentKind): void {
  const check = checkBuy(kind)
  if (!check.ok) {
    pushEvent('wreck_task_assigned', purchaseRefusalMessage(check.reason))
    return
  }

  const { standing } = marketContext()
  world.player.glass -= check.item.price
  // Written as a literal key: dialogue/flagCoverage.test.ts reads the source for it.
  world.flags['smuggler.standing'] = standing + 1
  world.equipment.push({
    id: `eq_${kind}_${world.equipment.length}`,
    kind,
    locationId: world.player.location,
    groupId: null,
    condition: 100,
  })
  pushEvent('glass_shipment_received', `Bought ${check.item.label} for ${check.item.price} saltglass.`)
}
