// src/types.dialogue.ts
// Conversation types: nodes, choices, and everything a choice can do.
//
// Split from types.ts, which had grown past the repository's file limit.
// Conversations are the interface to every other system in the game, so this
// is the largest single cluster of types and the natural seam.

import type { VillageId } from './types'

export interface DialogueNode {
  id: string;
  speaker: string;
  text: string;
  choices: DialogueChoice[];
}

export interface DialogueChoice {
  id: string;
  text: string;
  nextId: string | null;  // null = end dialogue
  effect?: DialogueEffect;
}

export interface DialogueEffect {
  loyaltyDelta?: number;
  influenceDelta?: number;
  glassDelta?: number;
  /** Story flags written when this choice is taken. */
  setFlags?: Record<string, boolean | number>;
  /** Numeric flag increments, applied after setFlags. */
  addFlags?: Record<string, number>;
  charismaDelta?: number;
  revealLocation?: VillageId;
  recruitCharacter?: string;
  /** Opens the market (MarketPanel.tsx) once the talk this choice ends has
   * closed. Only for a closing choice (nextId null) in a closeable tree;
   * anywhere else it does nothing. */
  openMarket?: true;
}

