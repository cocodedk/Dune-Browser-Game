import { describe, it, expect } from 'vitest'
import { dayLabel, durationLabel } from './dayWords'
import { DAY_SECONDS } from '../game-engine/TimeSystem'

describe('dayWords', () => {
  it('names the day and its second half', () => {
    expect(dayLabel(0)).toBe('0')
    expect(dayLabel(12 * DAY_SECONDS + 10)).toBe('12')
    expect(dayLabel(12 * DAY_SECONDS + DAY_SECONDS / 2)).toBe('12½')
  })

  it('rounds a span to half-days, and says when it is shorter', () => {
    expect(durationLabel(6)).toBe('under half a day')
    expect(durationLabel(DAY_SECONDS / 2)).toBe('half a day')
    expect(durationLabel(DAY_SECONDS)).toBe('1 day')
    expect(durationLabel(1.5 * DAY_SECONDS)).toBe('1½ days')
    expect(durationLabel(3 * DAY_SECONDS)).toBe('3 days')
  })
})
