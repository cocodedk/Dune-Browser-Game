import { describe, it, expect } from 'vitest'
import { NORMAL_TEST_SPEED, TEST_SPEED_MAX, TEST_SPEED_PARAM, testSpeedFrom } from './testSpeed'
import { MAX_FRAME_DELTA_MS } from '../frameLoop'
import { WAIT_SPEED } from '../../game-engine/pause'
import { DAY_SECONDS } from '../../game-engine/TimeSystem'

const MS_PER_SECOND = 1000
const asked = (value: string) => `?debug=1&${TEST_SPEED_PARAM}=${value}`

describe('testSpeedFrom', () => {
  it('runs at the chosen speed when the param is absent', () => {
    expect(testSpeedFrom('?debug=1', true)).toBe(NORMAL_TEST_SPEED)
  })

  it('ignores the param outside debug mode', () => {
    expect(testSpeedFrom(asked('40'), false)).toBe(NORMAL_TEST_SPEED)
  })

  it('uses the asked multiplier in debug mode', () => {
    expect(testSpeedFrom(asked('40'), true)).toBe(40)
  })

  it('clamps an out-of-range multiplier', () => {
    expect(testSpeedFrom(asked('1000'), true)).toBe(TEST_SPEED_MAX)
    expect(testSpeedFrom(asked('0'), true)).toBe(NORMAL_TEST_SPEED)
    expect(testSpeedFrom(asked('-5'), true)).toBe(NORMAL_TEST_SPEED)
  })

  it('ignores a value that is not a number', () => {
    expect(testSpeedFrom(asked('fast'), true)).toBe(NORMAL_TEST_SPEED)
  })
})

// The longest frame at the top speed and the largest multiplier stays under a
// day, so a frame crosses at most one day boundary. Multi-day jumps are
// still processed day by day (dayRunner.determinism.test.ts's catch-up test).
describe('the largest test-speed frame', () => {
  it('advances less than one game day', () => {
    const gameSeconds = (MAX_FRAME_DELTA_MS / MS_PER_SECOND) * WAIT_SPEED * TEST_SPEED_MAX
    expect(gameSeconds).toBeLessThan(DAY_SECONDS)
  })
})
