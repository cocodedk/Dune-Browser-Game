// src/game-engine/dragonfly/canUseDragonfly.ts
// The one gate for everything the repaired Dragonfly opens: orders to a crew
// the player is not standing with, and finding hidden places by prospecting.
// Both used to wait on prescience; the Saltglass plan replaces prescience
// with the Dragonfly (slice S36).

import type { WorldState } from '../../types'

/**
 * Whether the player has a working Dragonfly.
 *
 * Always false until S64 adds the Dragonfly's own state and repair; that
 * slice replaces this body with a real read of `world`.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- S64 reads world here
export function canUseDragonfly(_world: WorldState): boolean {
  return false
}
