// src/game-engine/economy/builtEndFields.ts
// Saltglass SKEEP: when act 2's goals are met (economy/actRun.ts sets the
// built-end flag), the authored glass fields still hidden
// (data/glassFields.ts: Rakehold, Ninefathom, Morrow) are revealed, so a
// player who keeps playing after the end card has glass to cut. Without
// them every field runs dry and the run is lost around day 120-132 on
// Normal (sim/agents/actTwoTithe.test.ts, check b). Decided 2026-12-05
// (docs/PRD/saltglass/04-decisions.md).

import { world } from '../GameState'
import { pushEvent } from '../EventSystem'
import { fieldDisplayName } from '../troops/fieldDisplayName'

/** "A, B and C". */
function listNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** The event line naming the fields just revealed. */
export function revealedFieldsMessage(names: readonly string[]): string {
  return `New glass fields are on your map: ${listNames(names)}. Send a crew there to keep cutting glass.`
}

/** Reveal every glass field still hidden and log one event naming them
 * (none hidden: no event). */
export function revealHiddenFields(): void {
  const hidden = world.glassFields.filter(f => !f.discovered)
  if (hidden.length === 0) return
  for (const field of hidden) field.discovered = true
  pushEvent('wreck_task_assigned', revealedFieldsMessage(hidden.map(f => fieldDisplayName(f.id))))
}
