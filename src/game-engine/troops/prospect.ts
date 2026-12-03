// src/game-engine/troops/prospect.ts
// PURE prospecting rules.
//
// Prospecting is the counterweight to harvesting: a crew sent to look for new
// sand produces nothing today in the hope of producing more later. That
// trade — income now against income later, against a deadline — is the
// central decision of the Act 1 slice.

export const BASE_FIND_CHANCE = 0.08
export const SKILL_FIND_BONUS = 0.002
export const RICHNESS_FIND_BONUS = 0.001
export const MAX_FIND_CHANCE = 0.35
export const TUTOR_MULTIPLIER = 1.5
export const FINDS_PER_REGION = 3
/**
 * Crew-days of prospecting with no wreck find after which the next find is
 * the first hidden clan place (S139). Act 1 needs a third pledge, and only
 * two clan places start on the map, so this keeps act 1 finishable; later
 * acts keep the plain find table. With a find every six or seven days, one
 * steady crew turns up the clan about a tithe cycle after it starts (sweep:
 * 2 days 69, 3 days 66, 5 days 57, 9 days 15 of 100 pathfinder runs leave
 * act 1).
 */
export const PROSPECT_DAYS_TO_WRECK = 3
/** world.flags key counting prospecting crew-days since the last wreck find. */
export const DAYS_WITHOUT_WRECK_FLAG = 'prospect.daysWithoutWreck'
/** Saltglass a buried cache holds: one gift's worth. */
export const CACHE_GLASS = 20
/** Share of finds that are a new field (the rest of resolveFind's table). */
export const FIELD_FIND_SHARE = 0.7

export type FindKind = 'field' | 'skill' | 'cache' | 'wreck' | 'nothing'

export interface FindOutcome {
  kind: FindKind
  /** Density rolled for a new field, when kind === 'field'. */
  density?: number
  /** Skill gained, when kind === 'skill'. */
  skillGain?: number
}

/**
 * Daily chance a crew turns something up.
 *
 * Capped at 35% so prospecting never becomes strictly better than harvesting;
 * it should feel like a gamble that pays off over a cycle, not a slot machine.
 */
export function findChance(
  prospectSkill: number,
  regionRichness: number,
  hasTutor: boolean,
): number {
  const raw =
    BASE_FIND_CHANCE +
    Math.max(0, prospectSkill) * SKILL_FIND_BONUS +
    Math.max(0, regionRichness) * RICHNESS_FIND_BONUS
  const withTutor = hasTutor ? raw * TUTOR_MULTIPLIER : raw
  return Math.min(MAX_FIND_CHANCE, withTutor)
}

/**
 * Resolve what was found. Both rolls are injected so tests are deterministic.
 *
 * `findRoll` decides whether anything was found at all; `tableRoll` picks from
 * the find table: 70% a new field, 15% nothing but experience, 10% a
 * buried saltglass cache, 5% a hidden wreck.
 */
export function resolveFind(
  chance: number,
  findRoll: number,
  tableRoll: number,
  regionRichness: number,
): FindOutcome {
  if (findRoll >= chance) return { kind: 'nothing' }

  if (tableRoll < FIELD_FIND_SHARE) {
    // Density is weighted by the region: a rich region yields richer sand.
    const span = 60
    const floor = 30
    const richnessLift = (Math.max(0, Math.min(100, regionRichness)) / 100) * 30
    const density = Math.round(
      Math.min(90, floor + richnessLift + (tableRoll / FIELD_FIND_SHARE) * (span - richnessLift)),
    )
    return { kind: 'field', density }
  }
  if (tableRoll < 0.85) return { kind: 'skill', skillGain: 3 }
  if (tableRoll < 0.95) return { kind: 'cache' }
  return { kind: 'wreck' }
}

/** Whether enough dry crew-days have already passed that the next find is a wreck. */
export function wreckDue(daysWithoutWreck: number): boolean {
  return daysWithoutWreck >= PROSPECT_DAYS_TO_WRECK
}

/**
 * Whether a region still has anything to give.
 *
 * Regions exhaust after three finds so the player is pushed outward instead of
 * grinding one safe region forever. Wreck finds do not count.
 */
export function regionExhausted(findsSoFar: number): boolean {
  return findsSoFar >= FINDS_PER_REGION
}

export function findMessage(outcome: FindOutcome): string {
  switch (outcome.kind) {
    case 'field':
      return `Your prospectors find a new glass field, density ${outcome.density}.`
    case 'skill':
      return 'No glass, but your crew learns to read the salt better.'
    case 'cache':
      return `Your crew digs up a buried cache and brings back ${CACHE_GLASS} saltglass.`
    case 'wreck':
      return 'Your prospectors find a wreck no map records.'
    case 'nothing':
      return ''
  }
}
