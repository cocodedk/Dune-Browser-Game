// src/game-engine/wreck/loyalty.ts
// PURE loyalty rules. Pledging is something the player earns through visits,
// gifts and dialogue — not a single free click.
//
// Loyalty is deliberately reversible in both directions: a neglected wreck
// unpledges, and an unpledged wreck can be won back. A one-way ratchet in
// either direction kills the middle game.

export const PLEDGE_THRESHOLD = 60
export const UNPLEDGE_THRESHOLD = 30
export const GIFT_GLASS_COST = 20
export const GIFT_LOYALTY_GAIN = 8
export const GIFT_PER_VISIT_CAP = 24
export const NEGLECT_DAYS = 10
export const NEGLECT_DECAY_PER_DAY = 1

export interface LoyaltyState {
  loyalty: number
  pledged: boolean
  lastVisitedDay: number
  giftedThisVisit: number
}

export type PledgeRefusal = 'not-loyal-enough' | 'charisma-cap' | 'already-pledged'

export type PledgeCheck =
  | { ok: true }
  | { ok: false; reason: PledgeRefusal }

function clampLoyalty(value: number): number {
  return Math.max(0, Math.min(100, value))
}

/**
 * Renown gained per deed.
 *
 * `world.charisma` was written by nothing at all: it started at 20 and stayed
 * there. The act2 -> act3 transition gates on charisma >= 50, so acts 3 and 4
 * — the forts, the endgame and every act-based ending — were unreachable in
 * normal play. Renown now comes from the three things that visibly grow a
 * house: wrecks sworn, tribute met, raids beaten.
 */
/**
 * Canonical-numbers decision (chunk W3g, docs/PRD/game-completion/
 * 03-opening-experience.md): dropped from 5 to 4. The starting contract
 * fixes charisma-20 capacity at 2 pledges AND the `opening-charisma-cap`
 * fixture requires a THIRD pledge attempt to refuse after exactly two
 * successful pledges. At +5, 20 -> 25 -> 30 opens a third slot after the
 * second pledge alone (maxPledged(30) = 3), making that fixture
 * unwritable. At +4: 20 -> 24 -> 28, capacity stays 2 after two pledges;
 * the third slot arrives only via CHARISMA_PER_TITHE (28 + 5 = 33 ->
 * maxPledged 3), i.e. a full tribute payment — which is exactly what
 * PledgePanel.tsx's charisma-cap recovery copy already names as a "next
 * known source", so the copy stays true under the new value with no
 * change of its own. CHARISMA_PER_TITHE and CHARISMA_PER_RAID are
 * untouched — this is the one authored balance change for this chunk.
 */
export const CHARISMA_PER_PLEDGE = 4
export const CHARISMA_PER_TITHE = 5
export const CHARISMA_PER_RAID = 5
/** Charisma per clan the player may hold: maxPledged = floor(charisma / this). */
export const CHARISMA_PER_CLAN = 10

/** How many wrecks the player may hold at a given charisma. */
export function maxPledged(charisma: number): number {
  return Math.floor(Math.max(0, charisma) / CHARISMA_PER_CLAN)
}

/**
 * Whether a pledge may be accepted.
 *
 * Each refusal is distinct so the UI can say *why*. "Nothing happened" is the
 * worst possible feedback for the single most important action in Act 1.
 */
export function checkPledge(
  state: LoyaltyState,
  charisma: number,
  currentlyPledged: number,
): PledgeCheck {
  if (state.pledged) return { ok: false, reason: 'already-pledged' }
  if (state.loyalty < PLEDGE_THRESHOLD) return { ok: false, reason: 'not-loyal-enough' }
  if (currentlyPledged >= maxPledged(charisma)) return { ok: false, reason: 'charisma-cap' }
  return { ok: true }
}

export function pledgeRefusalMessage(reason: PledgeRefusal): string {
  switch (reason) {
    case 'not-loyal-enough':
      return 'They do not trust you enough yet.'
    case 'charisma-cap':
      // Saltglass S145: name the way out. A capped player cannot win a
      // pledge, so the tithe is the action and the pledge only a source.
      return 'Your name does not carry far enough to win another clan yet. ' +
        `Pay a tithe in full to gain ${CHARISMA_PER_TITHE} charisma; each clan that pledges adds ${CHARISMA_PER_PLEDGE}. ` +
        `Every ${CHARISMA_PER_CLAN} charisma lets you hold one more clan.`
    case 'already-pledged':
      return 'They have already pledged to you.'
  }
}

export interface GiftResult {
  state: LoyaltyState
  glassSpent: number
  loyaltyGained: number
  accepted: boolean
}

/**
 * Offer glass for loyalty.
 *
 * Capped per visit so the player cannot simply buy a wreck outright the
 * moment they can afford it — they have to come back, which is what makes
 * travel time a real cost.
 */
export function giveGift(state: LoyaltyState, availableGlass: number): GiftResult {
  const remainingCap = GIFT_PER_VISIT_CAP - state.giftedThisVisit
  if (remainingCap <= 0 || availableGlass < GIFT_GLASS_COST) {
    return { state, glassSpent: 0, loyaltyGained: 0, accepted: false }
  }

  const gain = Math.min(GIFT_LOYALTY_GAIN, remainingCap)
  return {
    state: {
      ...state,
      loyalty: clampLoyalty(state.loyalty + gain),
      giftedThisVisit: state.giftedThisVisit + gain,
    },
    glassSpent: GIFT_GLASS_COST,
    loyaltyGained: gain,
    accepted: true,
  }
}

/** Reset the per-visit gift budget. Called on arrival, not on departure. */
export function onArrival(state: LoyaltyState, currentDay: number): LoyaltyState {
  return { ...state, lastVisitedDay: currentDay, giftedThisVisit: 0 }
}

export interface DecayResult {
  state: LoyaltyState
  unpledged: boolean
}

/**
 * Daily loyalty drift for a neglected wreck.
 *
 * Dropping below the unpledge threshold releases the wreck but leaves its
 * loyalty intact, so the player can win it back rather than losing it forever.
 */
export function decayLoyalty(
  state: LoyaltyState,
  currentDay: number,
  decayMultiplier: number,
): DecayResult {
  const daysSinceVisit = currentDay - state.lastVisitedDay
  if (daysSinceVisit < NEGLECT_DAYS) return { state, unpledged: false }

  const loyalty = clampLoyalty(
    state.loyalty - NEGLECT_DECAY_PER_DAY * Math.max(0, decayMultiplier),
  )
  const unpledged = state.pledged && loyalty < UNPLEDGE_THRESHOLD

  return {
    state: { ...state, loyalty, pledged: unpledged ? false : state.pledged },
    unpledged,
  }
}

/** Apply a dialogue-driven loyalty change. */
export function adjustLoyalty(state: LoyaltyState, delta: number): LoyaltyState {
  return { ...state, loyalty: clampLoyalty(state.loyalty + delta) }
}
