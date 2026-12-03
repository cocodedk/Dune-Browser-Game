import { describe, it, expect } from 'vitest'
import { crewIcons, fieldIcons } from './worldIcons'
import { createInitialState } from '../../game-engine/GameState'
import type { TroopGroup } from '../../game-engine/troops/types'

const PLACE = 'port_lumen'

function crew(id: string, extra: Partial<TroopGroup> = {}): TroopGroup {
  return {
    id, homeWreckId: PLACE, locationId: PLACE, size: 30,
    skills: { glass: 30, prospect: 25, military: 20, ecology: 15 },
    morale: 60, task: 'idle', taskTargetId: null, changeoverDaysLeft: 0, ...extra,
  }
}

describe('fieldIcons', () => {
  it('lists found fields only, marking worked-out ones', () => {
    const world = createInitialState()
    const found = world.glassFields.filter(f => f.discovered)
    found[0].remaining = 0
    const icons = fieldIcons(world)
    expect(icons.map(i => i.id)).toEqual(found.map(f => f.id))
    expect(icons[0]).toEqual({ id: found[0].id, ...found[0].position, exhausted: true })
    expect(icons.slice(1).every(i => !i.exhausted)).toBe(true)
  })
})

describe('crewIcons', () => {
  it('puts a harvesting crew on its field and others on their place, fanned out', () => {
    const world = createInitialState()
    const field = world.glassFields.find(f => f.discovered)!
    const place = world.villages.find(v => v.id === PLACE)!
    world.troopGroups = [
      crew('a'), crew('b'), crew('c', { task: 'harvest', taskTargetId: field.id }), crew('d', { locationId: 'nowhere' }),
    ]
    expect(crewIcons(world)).toEqual([
      { id: 'a', ...place.position, slot: 0 },
      { id: 'b', ...place.position, slot: 1 },
      { id: 'c', ...field.position, slot: 0 },
    ])
  })
})
