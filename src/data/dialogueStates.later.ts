// src/data/dialogueStates.later.ts
// Conversation states for the Act 2 and later cast. Split from
// dialogueStates.ts, which had reached the repository's file limit.
//
// Same rule as the main file: declaration order is priority, and the last
// entry for each character is the unconditional fallback.

import type { DialogueStateDef } from '../game-engine/dialogue/types'

export const LATER_ACT_STATES: DialogueStateDef[] = [
  // --- Captain Voss, training -------------------------------------------
  {
    id: 'rook.drilling',
    characterId: 'rook',
    condition: { op: 'gte', key: 'raids.repelled', value: 1 },
    rootNodeId: 'voss_drilling_root',
  },
  {
    id: 'rook.arrival',
    characterId: 'rook',
    condition: null,
    rootNodeId: 'voss_arrival_root',
  },

  // --- Dr. Vast, ecology -------------------------------------------------
  {
    id: 'marr.planting',
    characterId: 'marr',
    condition: { op: 'eq', key: 'taught.ecology', value: true },
    rootNodeId: 'vast_planting_root',
  },
  {
    id: 'marr.proposal',
    characterId: 'marr',
    condition: null,
    rootNodeId: 'vast_proposal_root',
  },

  // --- Odile Orrin --------------------------------------------------------
  {
    id: 'odile.alone',
    characterId: 'odile',
    condition: { op: 'eq', key: 'beat.duke_departed', value: true },
    rootNodeId: 'maren_alone_root',
  },
  {
    id: 'odile.counsel',
    characterId: 'odile',
    condition: null,
    rootNodeId: 'maren_counsel_root',
  },

  // --- Gorse Malvane, the field commander ----------------------------------
  {
    id: 'gorse.losing',
    characterId: 'gorse',
    condition: { op: 'gte', key: 'forts.destroyed', value: 1 },
    rootNodeId: 'varn_losing_root',
  },
  {
    id: 'gorse.confident',
    characterId: 'gorse',
    condition: null,
    rootNodeId: 'varn_confident_root',
  },

  // --- The Baron ---------------------------------------------------------
  {
    id: 'hesper.cornered',
    characterId: 'hesper',
    condition: { op: 'gte', key: 'forts.destroyed', value: 2 },
    rootNodeId: 'baron_cornered_root',
  },
  {
    id: 'hesper.truce',
    characterId: 'hesper',
    condition: null,
    rootNodeId: 'baron_truce_root',
  },

  // --- Pell Varga, the market --------------------------------------------
  {
    id: 'varga.regular',
    characterId: 'varga',
    condition: { op: 'gte', key: 'smuggler.standing', value: 1 },
    rootNodeId: 'meko_regular_root',
  },
  {
    id: 'varga.first',
    characterId: 'varga',
    condition: null,
    rootNodeId: 'meko_first_root',
  }
]
