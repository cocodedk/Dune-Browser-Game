// src/ui/goalOverlayCopy.test.ts
import { describe, it, expect } from 'vitest'
import { goalSubtitle, RUN_OVER_FALLBACK } from './goalOverlayCopy'
import type { GameEvent } from '../types'

const event = (id: string, type: GameEvent['type'], message: string): GameEvent => ({ id, type, message, timestamp: 0 })

describe('goalSubtitle', () => {
  it('shows the newest goal line, not an earlier act turn', () => {
    // Newest first, as pushEvent keeps the log.
    const events = [
      event('e3', 'poc_goal_achieved', 'The Company recalls you.'),
      event('e2', 'wreck_task_assigned', 'Your prospectors find a wreck no map records.'),
      event('e1', 'poc_goal_achieved', 'The story turns: chapter 2 begins.'),
    ]
    expect(goalSubtitle(events)).toBe('The Company recalls you.')
  })

  it('falls back when no goal line is logged', () => {
    expect(goalSubtitle([event('e1', 'wreck_task_assigned', 'x')])).toBe(RUN_OVER_FALLBACK)
  })
})
