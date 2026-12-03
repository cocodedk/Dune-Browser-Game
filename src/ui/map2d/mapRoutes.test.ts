import { describe, it, expect } from 'vitest'
import { knownRoutes } from './mapRoutes'
import { createInitialState } from '../../game-engine/GameState'
import { REGION_ADJACENCY } from '../../data/regionAdjacency'

describe('knownRoutes', () => {
  it('joins only discovered places in bordering regions, each pair once', () => {
    const world = createInitialState()
    const routes = knownRoutes(world.villages)
    expect(routes.length).toBeGreaterThan(0)
    const byId = new Map(world.villages.map(v => [v.id, v]))
    const pairs = new Set<string>()
    for (const { from, to } of routes) {
      const a = byId.get(from)!
      const b = byId.get(to)!
      expect(a.discovered && b.discovered).toBe(true)
      expect(a.regionId === b.regionId || REGION_ADJACENCY[a.regionId]?.includes(b.regionId)).toBe(true)
      const key = [from, to].sort().join('|')
      expect(pairs.has(key)).toBe(false)
      pairs.add(key)
    }
  })

  it('draws a route to a place once it is discovered', () => {
    const world = createInitialState()
    const hidden = world.villages.find(v => !v.discovered && knownRoutes(world.villages.map(p => ({ ...p, discovered: true })))
      .some(r => r.from === v.id || r.to === v.id))!
    const touches = () => knownRoutes(world.villages).some(r => r.from === hidden.id || r.to === hidden.id)
    expect(touches()).toBe(false)
    hidden.discovered = true
    expect(touches()).toBe(true)
  })
})
