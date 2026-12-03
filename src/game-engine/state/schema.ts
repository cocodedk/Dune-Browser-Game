// src/game-engine/state/schema.ts
// The save schema version and the envelope types built around it.

import type { WorldState } from '../../types'

/**
 * The Saltglass save schema version. There is no migration (S33): bump this
 * on any change to the on-disk shape, and every older save reads as no save.
 */
export const SCHEMA_VERSION = 1

/** What may be found on disk before it is checked: any version, any state. */
export interface StoredSave {
  version?: number
  savedAt: number
  state: unknown
}

/** A save envelope in the current schema, as the save path writes it. */
export interface CanonicalSaveEnvelope {
  version: typeof SCHEMA_VERSION
  savedAt: number
  state: CanonicalCampaignState
}

/**
 * The canonical campaign state a save/hash is built from.
 *
 * Three derived values are left out and rebuilt on every load
 * (persistence.ts's fromEnvelope): `goalAchieved` (from `ending`),
 * `factionProfiles` (static seed content, see data/factionProfiles.ts)
 * and `paused` (a save taken mid-pause must not restore frozen). Any other
 * field added to `WorldState` is canonical by default.
 */
export type CanonicalCampaignState = Omit<WorldState, 'goalAchieved' | 'factionProfiles' | 'paused'>
