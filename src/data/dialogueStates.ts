// src/data/dialogueStates.ts
// Which version of each character's conversation is offered, keyed by flags.
//
// Declaration order is priority: the most specific, most recent story state
// comes first, and the last entry for each character is the unconditional
// fallback. A data test enforces both rules over the whole roster.

import type { DialogueStateDef } from '../game-engine/dialogue/types'
import { REACHES_STATES } from './dialogueStates.reaches'
import { LATER_ACT_STATES } from './dialogueStates.later'

export const INITIAL_DIALOGUE_STATES: DialogueStateDef[] = [
  // --- Lord Aurel Orrin -------------------------------------------------------
  {
    id: 'duke.after_revelation',
    characterId: 'aurel',
    condition: { op: 'eq', key: 'beat.duke_revelation', value: true },
    rootNodeId: 'duke_after_revelation_root',
  },
  {
    id: 'duke.first_quota_due',
    characterId: 'aurel',
    condition: { op: 'gte', key: 'quota.cycle', value: 1 },
    rootNodeId: 'duke_first_quota_root',
  },
  {
    id: 'duke.briefing',
    characterId: 'aurel',
    condition: null,
    rootNodeId: 'duke_briefing_root',
  },

  // --- Castellan Brannock, the ledger ------------------------------------------
  {
    id: 'brannock.in_arrears',
    characterId: 'brannock',
    condition: { op: 'gte', key: 'quota.arrears', value: 1 },
    rootNodeId: 'vell_arrears_root',
  },
  {
    id: 'brannock.ledger',
    characterId: 'brannock',
    condition: null,
    rootNodeId: 'vell_ledger_root',
  },

  // --- Auditor Sable Venn, the Emperor's patience ----------------------------
  {
    id: 'venn.final_demand',
    characterId: 'venn',
    condition: { op: 'eq', key: 'act', value: 4 },
    rootNodeId: 'corvin_final_demand_root',
  },
  {
    id: 'venn.final_warning',
    characterId: 'venn',
    condition: { op: 'lte', key: 'quota.patience', value: 1 },
    rootNodeId: 'corvin_final_warning_root',
  },
  {
    id: 'venn.displeased',
    characterId: 'venn',
    condition: { op: 'lte', key: 'quota.patience', value: 2 },
    rootNodeId: 'corvin_displeased_root',
  },
  {
    id: 'venn.formal',
    characterId: 'venn',
    condition: null,
    rootNodeId: 'corvin_formal_root',
  },

  // --- Harrow, the first pledge ------------------------------------
  {
    id: 'harrow.pledged',
    characterId: 'harrow',
    condition: { op: 'eq', key: 'pledged.red_wall_sietch', value: true },
    rootNodeId: 'shadir_pledged_root',
  },
  {
    id: 'harrow.considering',
    characterId: 'harrow',
    condition: { op: 'gte', key: 'loyalty.red_wall_sietch', value: 40 },
    rootNodeId: 'shadir_considering_root',
  },
  {
    id: 'harrow.wary',
    characterId: 'harrow',
    condition: null,
    rootNodeId: 'shadir_wary_root',
  },

  // --- Isra, the scout --------------------------------------------------
  {
    id: 'isra.recruited',
    characterId: 'isra',
    condition: { op: 'eq', key: 'recruited.isra', value: true },
    rootNodeId: 'ysane_recruited_root',
  },
  {
    id: 'isra.first_meeting',
    characterId: 'isra',
    condition: null,
    rootNodeId: 'ysane_first_meeting_root',
  },

  // --- Old Wenna, the rituals -----------------------------------------
  {
    id: 'wenna.ritual_available',
    characterId: 'wenna',
    condition: {
      op: 'and',
      terms: [
        { op: 'gte', key: 'pledged.count', value: 1 },
        { op: 'lte', key: 'ritual.count', value: 2 },
      ],
    },
    rootNodeId: 'sova_ritual_root',
  },
  {
    id: 'wenna.greeting',
    characterId: 'wenna',
    condition: null,
    rootNodeId: 'sova_greeting_root',
  },

  // --- Joss, prospecting tutor ------------------------------------------
  {
    id: 'joss.taught',
    characterId: 'joss',
    condition: { op: 'eq', key: 'taught.prospecting', value: true },
    rootNodeId: 'pell_taught_root',
  },
  {
    id: 'joss.offer',
    characterId: 'joss',
    condition: null,
    rootNodeId: 'pell_offer_root',
  },

  ...LATER_ACT_STATES,
  ...REACHES_STATES,
]
