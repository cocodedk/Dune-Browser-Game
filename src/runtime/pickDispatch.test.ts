// src/runtime/pickDispatch.test.ts
// dispatchPick routes each decideVisit outcome to exactly one engine call.
// The engine calls are mocked so these tests pin the routing, not the
// travel or dialogue rules behind them.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { world, setWorld, createInitialState } from '../game-engine/GameState'
import { startTravel } from '../game-engine/TravelSystem'
import { startDialogue } from '../game-engine/DialogueSystem'
import { pushEvent } from '../game-engine/EventSystem'
import { EventBus } from '../EventBus'
import { dispatchPick } from './pickDispatch'

vi.mock('../EventBus', () => ({
  EventBus: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))
vi.mock('../game-engine/TravelSystem', () => ({ startTravel: vi.fn() }))
vi.mock('../game-engine/DialogueSystem', () => ({ startDialogue: vi.fn() }))
vi.mock('../game-engine/EventSystem', () => ({ pushEvent: vi.fn() }))

const SELECTED = 'village:selected'

function otherVillageId(): string {
  return world.villages.find(v => v.id !== world.player.location)!.id
}

beforeEach(() => {
  vi.clearAllMocks()
  setWorld(createInitialState())
})

describe('dispatchPick', () => {
  it('starts travel to a reachable village', () => {
    const target = otherVillageId()
    dispatchPick(target)
    expect(startTravel).toHaveBeenCalledWith(target)
    expect(startDialogue).not.toHaveBeenCalled()
    expect(EventBus.emit).toHaveBeenCalledWith(SELECTED, { villageId: target })
  })

  it('opens a dialogue at the current village', () => {
    const here = world.player.location
    dispatchPick(here)
    expect(startDialogue).toHaveBeenCalledTimes(1)
    expect(vi.mocked(startDialogue).mock.calls[0][1]).toBe(here)
    expect(startTravel).not.toHaveBeenCalled()
    expect(EventBus.emit).toHaveBeenCalledWith(SELECTED, { villageId: here })
  })

  it('pushes the event instead of a dialogue on the player\'s own village', () => {
    const here = world.villages.find(v => v.id === world.player.location)!
    here.owner = 'player'
    dispatchPick(here.id)
    expect(pushEvent).toHaveBeenCalledWith('village_selected', expect.stringContaining(here.name))
    expect(startDialogue).not.toHaveBeenCalled()
    expect(EventBus.emit).toHaveBeenCalledWith(SELECTED, { villageId: here.id })
  })

  it('does nothing and announces nothing when the pick is refused', () => {
    world.player.state = 'traveling'
    dispatchPick(otherVillageId())
    expect(startTravel).not.toHaveBeenCalled()
    expect(startDialogue).not.toHaveBeenCalled()
    expect(pushEvent).not.toHaveBeenCalled()
    expect(EventBus.emit).not.toHaveBeenCalled()
  })
})
