// src/ui/goalOverlayCopy.ts
// The end-of-run overlay's subtitle (GoalOverlay.tsx). PURE: no DOM.

import type { GameEvent } from '../types'

/** The subtitle when no ending line is in the log. */
export const RUN_OVER_FALLBACK = 'The run is over.'

/** The newest goal line in `events`, which the event log keeps newest first
 * (EventSystem.ts pushEvent). The oldest would be an earlier act turn, not
 * the ending. */
export function goalSubtitle(events: readonly GameEvent[]): string {
  return events.find(e => e.type === 'poc_goal_achieved')?.message ?? RUN_OVER_FALLBACK
}
