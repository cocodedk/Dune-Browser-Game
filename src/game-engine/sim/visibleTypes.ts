// src/game-engine/sim/visibleTypes.ts
// The shapes of the runner's player-visible read surface. visibleState.ts
// builds them; its header explains the boundary they draw.

import type { ObjectiveRecord } from '../acts/openingObjectives'
import type { PendingSettlement } from '../tithe/tithe'
import type { Projection } from '../tithe/projection'
import type { TravelCheck } from '../travel/rules'
import type { TroopTask, EquipmentKind } from '../troops/types'
import type { ActId } from '../acts/transitions'
import type { VillageId, FactionId } from '../../types'

/** DialoguePanel.tsx's own render fields (speaker, text, and the choice
 * buttons it maps `currentDialogueNode.choices` into) — the same shape
 * currentNode() (DialogueSystem.ts) already returns. */
export interface VisibleDialogue {
  treeId: string
  speaker: string
  text: string
  choices: { id: string; text: string }[]
}

/** One field in CrewCard.tsx's harvest list (discovered, glass left), with
 * the "N glass left in this field" its button shows. */
export interface VisibleField {
  id: string
  remaining: number
}

/** CrewCard.tsx's own field set (src/ui/CrewCard.tsx). */
export interface VisibleCrew {
  id: string
  homeWreckId: VillageId
  locationId: VillageId
  size: number
  task: TroopTask
  taskTargetId: string | null
  morale: number
  changeoverDaysLeft: number
}

/** The pledge/loyalty fields DestinationList.tsx and the wreck panels show. */
export interface VisibleWreck {
  villageId: VillageId
  /** PledgePanel.tsx's own `villageOwner !== 'clans'` gate (only a Fremen
   * wreck shows a pledge/gift panel at all) — WP04 chunk W4c: without this
   * a policy can only tell "not pledged" from "will never be pledgeable"
   * (Harkonnen/Atreides/neutral-owned villages, which world.wrecks has an
   * entry for too) by attempting and being refused, forever. */
  owner: FactionId
  pledgedToPlayer: boolean
  loyalty: number
  /** giftButtonVisibility.ts's own cap gate — GiftPanel.tsx hides its
   * button once `giftedThisVisit >= GIFT_PER_VISIT_CAP`. WP04 chunk W4c: a
   * policy needs this to tell "gift is legal now" from "come back later"
   * without spending a wasted action on a refusal. */
  giftedThisVisit: number
}

/** One owned piece of equipment: the market panel's issue list. */
export interface VisibleEquipment {
  id: string
  kind: EquipmentKind
  /** The crew carrying it, or null while it sits in stores. */
  groupId: string | null
}

export interface VisibleState {
  /** TitheLedger.tsx's own currentDay() read. */
  day: number
  /** The story's current act — the player sees "The story turns" when it moves. */
  act: ActId
  player: {
    location: VillageId
    state: 'idle' | 'traveling'
    glass: number
    /** PledgePanel.tsx's own "Pledges N/cap" row (`maxPledged(world
     * .charisma)`) and its charisma-cap refusal text — WP04 chunk W4c: a
     * policy needs this to know a pledge attempt is capped before trying,
     * the same number the panel already shows the player. */
    charisma: number
  }
  /** ObjectivePanel.tsx's current-step read (acts/openingObjectives.ts). */
  activeObjective: ObjectiveRecord | null
  /** null outside a due deadline — same shape TitheLedger/SettleModal render. */
  pendingSettlement: PendingSettlement | null
  /** TitheLedger.tsx's own projectIncome() call, same inputs. */
  projection: Projection
  /** TitheLedger.tsx's own always-on read (not gated on a pending decision,
   * unlike `pendingSettlement` above) — patience pips, the arrears row, and
   * the due/days headline are on screen every day the ledger panel is
   * mounted. WP04 chunk W4c: `reactive`'s "patience loss" warning and
   * `recovery`'s "starts from patience 1" precondition both need a live
   * patience/arrears read that does not wait for a deadline to exist. */
  tithe: {
    patience: number
    arrears: number
    amountDue: number
    daysRemaining: number
  }
  /** Owned equipment, one row per world.equipment entry. */
  equipment: VisibleEquipment[]
  /** CrewCard.tsx's per-crew fields, one row per world.troopGroups entry. */
  crews: VisibleCrew[]
  /** DestinationList.tsx's per-wreck pledge/loyalty fields. */
  wrecks: VisibleWreck[]
  /** null when no conversation is open — otherwise DialoguePanel.tsx's own
   * render fields, via the same currentNode() the panel reads. */
  dialogue: VisibleDialogue | null
  /** DestinationList.tsx's own per-row check — call with a candidate id. */
  travelCheck: (targetId: VillageId) => TravelCheck
  /** DestinationList.tsx's own `world.villages.filter(v => v.discovered)`
   * read — the exact set that panel lists as reachable destinations at
   * all. WP04 chunk W4c: a multi-hop route (e.g. Arrakeen -> Red Wall,
   * two regions apart per data/regionAdjacency.ts) must route only through
   * villages the player could actually see on the map; several regions
   * that are graph-adjacent start undiscovered (data/villages.ts), so a
   * policy computing its own route needs this set to avoid proposing a
   * hop `travelCheck` would refuse 'undiscovered'. */
  discoveredVillageIds: VillageId[]
  /** CrewCard.tsx's own `recommendedField(current?.position, glassFields)`
   * call, mirrored as a callback (the same shape `travelCheck` already
   * uses) rather than exposing raw field positions — the UI never renders
   * a position number either, only the ★-marked recommendation it derives
   * from one. WP04 chunk W4c: `novice`/`capacity`/`recovery` all pick a
   * field the same way the crew panel's own star does, never a forecast of
   * their own. Null when the village is unknown or nothing qualifies (see
   * harvestRecommendation.ts's own doc). */
  recommendedFieldId: (locationId: VillageId) => string | null
  /** CrewCard.tsx's own harvest list: discovered fields with glass left. */
  fields: VisibleField[]
  /** ObjectiveBanner.tsx's own builtEndReached() read: the banner says the
   * built game is finished (acts/builtEnd.ts). */
  builtEnd: boolean
}
