import { describe, it, expect } from 'vitest'
import { createInitialState } from '../game-engine/GameState'
import { advanceMoments, trustGain, type MomentSnapshot } from './moments'
import type { WorldState } from '../types'

const PAID = 'tithe.paidInFull'

function step(prev: MomentSnapshot | null, world: WorldState) {
  return advanceMoments(prev, world)
}

describe('moments', () => {
  it('a fresh world is the baseline and fires nothing', () => {
    expect(step(null, createInitialState()).moments).toEqual([])
  })

  it('fires pledge when a wreck becomes pledged, once', () => {
    const world = createInitialState()
    const base = step(null, world).snapshot
    world.wrecks[0].pledgedToPlayer = true
    const first = step(base, world)
    expect(first.moments).toEqual(['pledge'])
    expect(step(first.snapshot, world).moments).toEqual([])
  })

  it('fires pledge when one wreck is released as another pledges', () => {
    const world = createInitialState()
    world.wrecks[0].pledgedToPlayer = true
    const base = step(null, world).snapshot
    world.wrecks[0].pledgedToPlayer = false
    world.wrecks[1].pledgedToPlayer = true
    expect(step(base, world).moments).toEqual(['pledge'])
  })

  it('fires tithe only when the paid-in-full count rises', () => {
    const world = createInitialState()
    let snap = step(null, world).snapshot
    world.flags['tithe.cycle'] = 1 // a partial or missed payment moves the cycle only
    snap = step(snap, world).snapshot
    world.flags[PAID] = 1
    expect(step(snap, world).moments).toEqual(['tithe'])
  })

  it('fires delivery the first time a field is worked, never again', () => {
    const world = createInitialState()
    let snap = step(null, world).snapshot
    const field = world.glassFields[0]
    field.remaining = field.capacity - 1
    const first = step(snap, world)
    expect(first.moments).toEqual(['delivery'])
    snap = first.snapshot
    field.remaining = field.capacity - 2
    expect(step(snap, world).moments).toEqual([])
  })

  it('a fading storm field is not a delivery', () => {
    const world = createInitialState()
    const snap = step(null, world).snapshot
    world.glassFields[0].bornDay = 3
    world.glassFields[0].remaining = 0
    expect(step(snap, world).moments).toEqual([])
  })

  it('a loaded or new world re-baselines silently', () => {
    const old = createInitialState()
    const snap = step(null, old).snapshot
    const loaded = createInitialState()
    loaded.wrecks[0].pledgedToPlayer = true
    loaded.flags[PAID] = 2
    loaded.glassFields[0].remaining = 0
    expect(step(snap, loaded).moments).toEqual([])
  })

  it('trust gain counts rises at the same place in the same world only', () => {
    const world = createInitialState()
    const at = (placeId: string, value: number, w: WorldState = world) => ({ world: w, placeId, value })
    expect(trustGain(null, at('a', 30))).toBe(0)
    expect(trustGain(at('a', 30), at('a', 35))).toBe(5)
    expect(trustGain(at('a', 35), at('a', 30))).toBe(0)
    expect(trustGain(at('a', 30), at('b', 60))).toBe(0)
    expect(trustGain(at('a', 30), at('a', 60, createInitialState()))).toBe(0)
  })
})
