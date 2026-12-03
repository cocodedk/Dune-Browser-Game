// src/game-engine/position/position.test.ts

import { describe, it, expect } from 'vitest'
import { describePosition, regionDescriptor } from './whereami'
import { world as liveWorld } from '../GameState'
import { canvasToLatLon } from './canvasToLatLon'
import { SOURCE_WIDTH, SOURCE_HEIGHT } from '../../data/mapSize'
import type { WorldState } from '../../types'

const toLatLon = (p: { x: number; y: number }) =>
  canvasToLatLon(p, SOURCE_WIDTH, SOURCE_HEIGHT)

/** A world standing at Sietch Tabr, optionally under way. */
function at(location: string, travelTo?: string, arrivalIn = 0): WorldState {
  return {
    ...liveWorld,
    time: 0,
    player: {
      ...liveWorld.player,
      location,
      travelTarget: travelTo ?? null,
      state: travelTo ? 'traveling' : 'idle',
      arrivalTime: arrivalIn,
    },
  } as WorldState
}

describe('regionDescriptor', () => {
  it('calls out the far side first', () => {
    expect(regionDescriptor({ lat: 0, lon: 140 })).toBe('far side')
    expect(regionDescriptor({ lat: 40, lon: -150 })).toBe('far side')
  })

  it('splits the near side by latitude', () => {
    expect(regionDescriptor({ lat: 25, lon: 0 })).toBe('northern reach')
    expect(regionDescriptor({ lat: -25, lon: 0 })).toBe('southern reach')
    expect(regionDescriptor({ lat: 0, lon: 0 })).toBe('central erg')
  })

  it('puts every real settlement somewhere non-empty', () => {
    // Data-driven, so the thresholds stay honest if settlements move.
    const seen = new Set(
      liveWorld.villages.map(v => regionDescriptor(toLatLon(v.position))),
    )
    expect(seen.size).toBeGreaterThan(1)
    for (const v of liveWorld.villages) {
      expect(regionDescriptor(toLatLon(v.position)).length).toBeGreaterThan(0)
    }
  })
})

describe('describePosition', () => {
  it('names the place when standing still', () => {
    const r = describePosition({ world: at('saint_ebba'), mode: 'strategic', toLatLon })
    expect(r.headline).toContain('Saint Ebba')
    expect(r.detail.length).toBeGreaterThan(0)
  })

  it('names both ends while travelling', () => {
    const r = describePosition({
      world: at('saint_ebba', 'terns_keel', 10), mode: 'flight', toLatLon,
    })
    expect(r.headline).toContain('Saint Ebba')
    expect(r.headline).toContain("The Tern's Keel")
  })

  it('says you are inside when you are inside', () => {
    const r = describePosition({ world: at('saint_ebba'), mode: 'location', toLatLon })
    expect(r.headline).toMatch(/^Inside /)
  })

  it('never throws on a broken location', () => {
    const r = describePosition({ world: at('nowhere'), mode: 'strategic', toLatLon })
    expect(r.headline.length).toBeGreaterThan(0)
    expect(r.detail.length).toBeGreaterThan(0)
  })
})
