// src/ui/objectiveCopy.ts
// Player-facing wording for the opening's seven-step objective chain.
// game-engine/acts/openingObjectives.ts owns the IDs and completion state;
// this module owns every word the player reads about them — 02-runtime-
// consolidation.md "Campaign status": "UI wording is authored outside the
// engine query." Plain, direct copy per 03-opening-experience.md's Teaching
// sequence beats — NOT dialogue content (W3c/d/e author character speech;
// the `why` text below is a stand-in until that content exists).

import type { ObjectiveId } from '../game-engine/acts/openingObjectives'
import type { ActId } from '../game-engine/acts/transitions'
import { BUILT_END_BANNER } from './builtEndCopy'

export interface ObjectiveCopy {
  /** One verb-first sentence (03 "Objective presentation"). */
  title: string
  /** At most two short clarifying lines. */
  substeps?: [string] | [string, string]
  /** Stand-in for the "latest character-authored explanation" the Why
   *  expander shows once W3c-e's dialogue exists to author it for real. */
  why: string
}

export const OBJECTIVE_COPY: Record<ObjectiveId, ObjectiveCopy> = {
  'act1.receive_briefing': {
    title: 'Hear Lord Aurel’s briefing',
    why: 'The Company’s tithe is due, and House Orrin needs rake crews from ' +
      'the wreck clans to meet it. Lord Aurel explains the demand first.',
  },
  'act1.read_ledger': {
    title: 'Read the tithe ledger',
    why: 'Castellan Brannock keeps the numbers: what is owed, what is in ' +
      'stock, and what a house with no crew can cover before the deadline.',
  },
  'act1.travel_red_wall': {
    title: "Travel to The Tern's Keel",
    substeps: ['Reachable on foot from Port Lumen, by way of The Morrow'],
    why: 'Meeting the tithe needs a working rake crew. Every crew comes from ' +
      'a wreck clan that trusts you enough to pledge one.',
  },
  'act1.earn_trust': {
    title: 'Earn Harrow’s trust',
    substeps: ['Trust must reach 60 before a pledge is offered'],
    why: 'A pledge is a wreck clan putting its own people under your ' +
      'orders. A clan does not give one to a stranger who simply asks.',
  },
  'act1.order_first_harvest': {
    title: 'Put your first rake crew to work',
    // 03 "Recovery and refusal behavior": "Waits with no crew order |
    // ...objective points to the idle crew without automatically assigning
    // it" — named explicitly rather than a generic "assign them", so the
    // objective line itself is the pointer this recovery row calls for.
    substeps: ['Your new crew stands idle until you assign a glass field'],
    why: 'A pledge alone earns nothing. Saltglass only comes in once a ' +
      'crew is cutting a glass field.',
  },
  'act1.prepare_q1': {
    title: 'Prepare to meet the first tithe',
    // 03 "Beat 5": "presents two valid plans rather than one forced
    // instruction" — reserve (keep the one crew working) and invest (a
    // second pledge at Tabr). Neither is scripted as correct; both are
    // legal through Q1 (03's opening-reserve-line/opening-invest-line
    // fixtures, WP03e).
    substeps: [
      'Reserve: keep the field worked, spend nothing further',
      'Invest: visit Saint Ebba, build trust, and gain a second crew',
    ],
    why: 'The first tithe is due on day 12. Falling short costs the ' +
      'Company’s patience, not the game, if you watch the ledger before then.',
  },
  'opening.complete': {
    title: 'Opening complete',
    why: 'The first tithe is settled. Act 1 continues from here.',
  },
}

/** Saltglass S129: act1.earn_trust once the clan's trust has reached the
 * pledge threshold. The step itself stays open until the pledge is taken
 * (EARNED_TRUST_FLAG), so the banner names that next action instead. */
export const TRUST_MET_COPY: ObjectiveCopy = {
  title: 'Ask Harrow’s clan to pledge to you',
  substeps: ['Harrow trusts you enough now. Press Pledge the clan in the side panel.'],
  why: OBJECTIVE_COPY['act1.earn_trust'].why,
}

/** Friendly labels for the panel-key half of ObjectiveTargetHint. */
export const PANEL_LABELS: Record<string, string> = {
  'tithe-ledger': 'Tithe Ledger',
  'crew-panel': 'Crew',
}

/**
 * Shown in Act 1 once every step of the opening chain — including
 * `opening.complete` itself — is done, i.e. `activeOpeningObjective(world)`
 * returns null (game-engine/acts/openingObjectives.ts), and actOneStep has no
 * step to name. A single placeholder line rather
 * than a real Act 1 objective: WP05 owns Act 1's own objective content
 * (docs/PRD/game-completion/progress.md Round 11 — "W3a builds the minimal
 * act1 objective-record seam and WP05 extends it — no parallel-build").
 * This chunk (W3e) only decides the panel must show SOMETHING here rather
 * than going blank (03 "Objective presentation": "At no point may the only
 * current goal be... a raw flag name" — an empty panel is the same failure
 * by omission).
 */
export const POST_OPENING_PLACEHOLDER =
  'Act 1 continues: it ends once three tithes are paid in full and three clans have pledged to you. To find new clans, send a crew with a skiff to prospect.'

/** Saltglass SA1: acts 2 to 4 have no objective steps yet (SA5 to SA7), so
 * the banner shows this neutral line, never the Act 1 goals above. */
export const LATER_ACT_PLACEHOLDER =
  'A new act has begun. Keep your crews at work and pay each tithe when it falls due.'

/** The placeholder line for the current act: Act 1's goals only in Act 1;
 * once the built game has ended (Saltglass SEND), the line that says so. */
export function placeholderFor(act: ActId, builtEnd: boolean): string {
  if (builtEnd) return BUILT_END_BANNER
  return act === 'act1' ? POST_OPENING_PLACEHOLDER : LATER_ACT_PLACEHOLDER
}
