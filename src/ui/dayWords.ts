// src/ui/dayWords.ts
// S134: the player reads time in days and half-days, never in game seconds.
import { DAY_SECONDS } from '../game-engine/TimeSystem'

const HALF_DAY_SECONDS = DAY_SECONDS / 2
const HALF_MARK = '½'

/** The day number a game time falls on, with ½ in its second half: "12", "12½". */
export function dayLabel(seconds: number): string {
  const day = Math.floor(seconds / DAY_SECONDS)
  return seconds % DAY_SECONDS >= HALF_DAY_SECONDS ? `${day}${HALF_MARK}` : `${day}`
}

/** A span of game time to the nearest half-day: "under half a day", "half a day", "1 day", "1½ days". */
export function durationLabel(seconds: number): string {
  if (seconds < HALF_DAY_SECONDS) return 'under half a day'
  const halves = Math.round(seconds / HALF_DAY_SECONDS)
  if (halves === 1) return 'half a day'
  const whole = Math.floor(halves / 2)
  const amount = halves % 2 === 0 ? `${whole}` : `${whole}${HALF_MARK}`
  return halves === 2 ? '1 day' : `${amount} days`
}
