// src/ui/SettlementModal.helpers.ts
// Pure helpers split out of SettlementModal.tsx (W3i remediation pushed that
// file to 211/200 lines) — no JSX, no store access, so these need no DOM to
// test and no reason to live inside the component module itself.

import { ARREARS_SURCHARGE, MAX_PATIENCE, type PaymentOutcome, type PendingSettlement } from '../game-engine/tithe/tithe'
import { defaultSettleAmount } from '../game-engine/tithe/settlement'
import { ACT1_FULL_TITHES, ACT_ORDER, type ActId } from '../game-engine/acts/transitions'

/**
 * 03-opening-experience.md Beat 7's settlement wording, shared by every
 * preview SettlementModal.tsx shows (full-result, minimum-result, and the
 * live selected-amount preview) — one function, called against settleTithe's
 * own PaymentOutcome each time, never a second estimate of the band rule.
 */
export function bandMessage(outcome: PaymentOutcome): string {
  const owed = outcome.tithe.arrears.toFixed(0)
  if (outcome.band === 'full') return "The Company's patience is restored and nothing is left owing."
  if (outcome.band === 'partial') return `The Company's patience holds; ${owed} is added to the next tithe.`
  return `The Company's patience falls to ${outcome.tithe.patience} of ${MAX_PATIENCE}; ${owed} is added to the next tithe.`
}

/**
 * The untouched-input default, floored (not rounded) to one decimal — every
 * other figure in this modal is integer or one decimal, but the raw stock
 * float (63.206138100000004, evidence finding C1) rounding UP can exceed
 * `legalRange.max` by float error (66.1774507469833 rounds to 66.2, which
 * the engine then refuses as amount-exceeds-available); floor never can.
 * This is the ONE place the default is computed, so the displayed value, the
 * Enter-key submit, and the Settle-button submit all read the identical
 * number — an untouched confirm can never submit something other than what
 * the input shows.
 */
export function flooredDefault(pending: PendingSettlement): number {
  return Math.floor(defaultSettleAmount(pending) * 10) / 10
}

/** Percent per whole, for showing the engine's surcharge rate as "25%". */
const PERCENT = 100

/** One decimal at most, trailing ".0" dropped — matches flooredDefault's precision. */
function oneDecimal(n: number): string {
  return String(Math.round(n * 10) / 10)
}

/**
 * How the carried amount is worked out, read off settleTithe's own outcome
 * (shortfall, band, arrears) and the same ARREARS_SURCHARGE settleTithe
 * applies — never a second estimate of the rule. Partial band: shortfall x
 * (1 + rate), rounded. Short band: the shortfall is carried with no
 * surcharge, shown whole like bandMessage's figure. Full band: nothing is
 * carried, so there is no sum to show (null).
 */
export function carriedArithmetic(outcome: PaymentOutcome): string | null {
  if (outcome.band === 'full') return null
  const owed = outcome.tithe.arrears.toFixed(0)
  if (outcome.band === 'short') return `How this is worked out: ${owed} short, carried with no late charge.`
  const short = oneDecimal(outcome.shortfall)
  const factor = 1 + ARREARS_SURCHARGE
  const exact = oneDecimal(outcome.shortfall * factor)
  const rounded = Number.isInteger(Number(exact)) ? '' : ', rounded'
  const pct = Math.round(ARREARS_SURCHARGE * PERCENT)
  return `How this is worked out: ${short} short × ${factor} (a ${pct}% late charge) = ${owed}${rounded}.`
}

const FIRST_ACT: ActId = ACT_ORDER[0]

/**
 * S144: what a choice means for finishing act 1 — only a tithe paid in full
 * counts (economy/settlementRun.ts raises tithe.paidInFull on band 'full'
 * alone). Null outside act 1, or once enough are paid in full, where the
 * count no longer matters.
 */
export function actCostLine(outcome: PaymentOutcome, act: ActId, paidInFull: number): string | null {
  if (act !== FIRST_ACT || paidInFull >= ACT1_FULL_TITHES) return null
  if (outcome.band === 'full') return 'This counts as a tithe paid in full, which you need to finish act 1.'
  return 'A part payment does not count as paid in full, so it does not help you finish act 1.'
}

/** Keeps a typed amount inside the legal range; an empty or invalid entry reads as the minimum. */
export function clampAmount(value: number, range: PendingSettlement['legalRange']): number {
  if (Number.isNaN(value)) return range.min
  return Math.min(range.max, Math.max(range.min, value))
}
