// src/ui/crewOrderMarks.ts
// A crew that has had orders is no longer new, so its "no orders" card is
// put away for good — whether the order came from the card or the sidebar.
// Kept in the same device-side dismissed map as "Not yet" (localSettings.ts),
// never in WorldState, whose flags are hashed by parityView.ts.

import type { TroopGroup } from '../game-engine/troops/types'
import { harvestPromptKey } from './centreGuidance'
import { isMarkDismissed, dismissMark, type KeyValueStore } from './settings/localSettings'

/** Mark every working crew's card as done. Writes only what is new: the
 * world ticks every ~100ms and this runs on each render. */
export function markOrderedCrews(groups: readonly TroopGroup[], store?: KeyValueStore | null): void {
  for (const group of groups) {
    if (group.task === 'idle') continue
    const key = harvestPromptKey(group.id)
    if (!isMarkDismissed(key, store)) dismissMark(key, store)
  }
}
