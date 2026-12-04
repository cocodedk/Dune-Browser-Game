// src/game-engine/troops/prospect.ts
// PURE prospecting rules.
//
// Prospecting is the counterweight to harvesting: a crew sent to look for new
// sand produces nothing today in the hope of producing more later. That
// trade — income now against income later, against a deadline — is the
// central decision of the Act 1 slice.

import type { WorldState } from '../../types'
import { CYCLE_DAYS } from '../tithe/tithe'

export const BASE_FIND_CHANCE = 0.08
export const SKILL_FIND_BONUS = 0.002
export const RICHNESS_FIND_BONUS = 0.001
export const MAX_FIND_CHANCE = 0.35
export const TUTOR_MULTIPLIER = 1.5
export const FINDS_PER_REGION = 3
/**
 * Days of prospecting with no wreck find after which a crew finds the first
 * hidden clan place, with no luck roll (S139, S142). Act 1 needs a third
 * pledge, and only two clan places start on the map, so this keeps act 1
 * finishable on a known day; later acts keep the plain find table. A day
 * counts once however many crews prospect, so one crew finds the clan in
 * exactly this many days: one tithe cycle, so a crew sent out after one
 * tithe has the clan by the next. S131 pathfinder sweep, runs of 100 that
 * leave act 1 by day 44: 3 to 10 days all 100, 12 days and up 5 (the find
 * then lands too late); one cycle keeps clear of that edge.
 */
export const PROSPECT_DAYS_TO_WRECK = CYCLE_DAYS
/** world.flags key counting prospecting days since the last wreck find. */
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

/** Whether today's prospecting day count has reached the guaranteed clan find. */
export function wreckDue(daysWithoutWreck: number): boolean {
  return daysWithoutWreck >= PROSPECT_DAYS_TO_WRECK
}

/** Prospecting days left until the guaranteed clan find, counting the day it lands. */
export function daysToClanFind(daysWithoutWreck: number): number {
  return Math.max(1, PROSPECT_DAYS_TO_WRECK - daysWithoutWreck)
}

type ClanFindState = Pick<WorldState, 'act' | 'flags' | 'villages'>

/** Prospecting days counted since the last wreck find, read off the save's flags. */
export function daysWithoutWreck(flags: Record<string, unknown>): number {
  const value = flags[DAYS_WITHOUT_WRECK_FLAG]
  return typeof value === 'number' ? value : 0
}

/**
 * Days until a prospecting crew finds a hidden clan, or null when no
 * countdown runs: past act 1, or with no hidden clan left.
 */
export function clanFindCountdown(state: ClanFindState): number | null {
  if (state.act !== 'act1') return null
  if (!state.villages.some(v => !v.discovered && v.owner === 'clans')) return null
  return daysToClanFind(daysWithoutWreck(state.flags))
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
