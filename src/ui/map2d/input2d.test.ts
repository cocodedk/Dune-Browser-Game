import { describe, it, expect } from 'vitest'
import { EventBus } from '../../EventBus'
import { FLIGHT_SKIP_GATE_MS } from '../../runtime/travelSkipGate'
import type { EngineSignal } from '../../game-render/core/SceneModes'
import { SKIP_KEY, attachInput2D, keySignal, type KeyTarget } from './input2d'

const SKIP = { kind: 'travel_complete' }
const ASCEND = { kind: 'ascend' }

describe('keySignal', () => {
  it('skips a flight only once the gate has passed', () => {
    expect(keySignal(SKIP_KEY, 'flight', FLIGHT_SKIP_GATE_MS - 1)).toBeNull()
    expect(keySignal(SKIP_KEY, 'flight', FLIGHT_SKIP_GATE_MS)).toEqual(SKIP)
  })

  it('ascends from a location', () => {
    expect(keySignal(SKIP_KEY, 'location', 0)).toEqual(ASCEND)
  })

  it('does nothing on the map or for other keys', () => {
    expect(keySignal(SKIP_KEY, 'strategic', FLIGHT_SKIP_GATE_MS)).toBeNull()
    expect(keySignal(SKIP_KEY, 'surface', FLIGHT_SKIP_GATE_MS)).toBeNull()
    expect(keySignal('Enter', 'location', 0)).toBeNull()
  })
})

/** A keydown target that records its one listener, plus a settable clock. */
function harness(modalOpen = { value: false }) {
  let listener: ((event: { key: string }) => void) | null = null
  const target: KeyTarget = {
    addEventListener: (_type, l) => { listener = l },
    removeEventListener: (_type, l) => { if (listener === l) listener = null },
  }
  const clock = { ms: 0 }
  const applied: EngineSignal[] = []
  const detach = attachInput2D(s => applied.push(s), target, () => clock.ms, () => modalOpen.value)
  const press = (key: string) => listener?.(({ key }))
  return { target, clock, applied, detach, press, attached: () => listener !== null }
}

describe('attachInput2D', () => {
  it('times the gate from the flight start, for Escape and the Skip button', () => {
    const h = harness()
    h.clock.ms = 1000
    EventBus.emit('scene:mode', { mode: 'flight' })
    h.clock.ms = 1000 + FLIGHT_SKIP_GATE_MS - 1
    h.press(SKIP_KEY)
    EventBus.emit('player:skip_travel', {})
    expect(h.applied).toEqual([])
    h.clock.ms = 1000 + FLIGHT_SKIP_GATE_MS
    h.press(SKIP_KEY)
    EventBus.emit('player:skip_travel', {})
    expect(h.applied).toEqual([SKIP, SKIP])
    h.detach()
  })

  it('ascends from a location on Escape but not on the Skip button', () => {
    const h = harness()
    EventBus.emit('scene:mode', { mode: 'location' })
    EventBus.emit('player:skip_travel', {})
    h.press(SKIP_KEY)
    expect(h.applied).toEqual([ASCEND])
    h.detach()
  })

  it('ignores Escape while a modal is open, then answers it again', () => {
    const modalOpen = { value: true }
    const h = harness(modalOpen)
    EventBus.emit('scene:mode', { mode: 'location' })
    h.press(SKIP_KEY)
    expect(h.applied).toEqual([])
    modalOpen.value = false
    h.press(SKIP_KEY)
    expect(h.applied).toEqual([ASCEND])
    h.detach()
  })

  it('stops listening once detached', () => {
    const h = harness()
    EventBus.emit('scene:mode', { mode: 'location' })
    h.detach()
    expect(h.attached()).toBe(false)
    h.press(SKIP_KEY)
    EventBus.emit('player:skip_travel', {})
    expect(h.applied).toEqual([])
  })
})
