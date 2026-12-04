import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('../../runtime/pickDispatch', () => ({ dispatchPick: vi.fn() }))
vi.mock('../../game-engine/DialogueSystem', async importOriginal => ({
  ...await importOriginal<typeof import('../../game-engine/DialogueSystem')>(),
  currentNode: vi.fn(() => null),
}))

import { EventBus } from '../../EventBus'
import { world, setWorld, createInitialState } from '../../game-engine/GameState'
import { currentNode } from '../../game-engine/DialogueSystem'
import { travelCheckTo } from '../../game-engine/TravelSystem'
import { dispatchPick } from '../../runtime/pickDispatch'
import { INITIAL_CHARACTERS } from '../../data/characters'
import { buildPendingSettlement } from '../../game-engine/tithe/settlement'
import type { DialogueNode } from '../../types'
import {
  ACTION_TOOL_NAMES, CLOCK_HELD, NO_CONVERSATION, NO_SUCH_REPLY, SPEED_NOT_OFFERED, TITHE_HOLDS_CLOCK,
  actionToolDefs, chooseOption, pause, selectPlace, setSpeed, speak, travel, waitForEvent,
} from './actionTools'
import { BRIEFING_COMPLETE_FLAG } from '../../game-engine/acts/openingObjectives'

const OK = { ok: true, reason: null }
const UNDER_WAY = 'You are under way — arrive before you speak to anyone.'
const UNKNOWN_PLACE = 'No such place is known to you.'
const NODE: DialogueNode = { id: 'n1', speaker: 'Thufir', text: 'Well?', choices: [{ id: 'c1', text: 'Go on.', nextId: null }] }

/** A place the player may travel to from the start. */
const reachable = (): string => world.villages.find(v => travelCheckTo(v.id).ok)!.id

describe('WebMCP action tools', () => {
  let emit: ReturnType<typeof vi.spyOn>
  beforeEach(() => {
    vi.clearAllMocks()
    setWorld(createInitialState())
    emit = vi.spyOn(EventBus, 'emit')
  })
  afterEach(() => { emit.mockRestore() })

  it('select_place picks through dispatchPick, and refuses while under way or out of reach', () => {
    const target = reachable()
    expect(selectPlace({ placeId: target })).toEqual(OK)
    expect(dispatchPick).toHaveBeenCalledWith(target)
    const far = world.villages.find(v => v.id !== world.player.location && !travelCheckTo(v.id).ok)!
    expect(selectPlace({ placeId: far.id }).ok).toBe(false)
    world.player.state = 'traveling'
    expect(selectPlace({ placeId: target })).toEqual({ ok: false, reason: UNDER_WAY })
    expect(dispatchPick).toHaveBeenCalledTimes(1)
  })

  it('travel sends player:travel, and refuses an unknown place with the travel words', () => {
    const target = reachable()
    expect(travel({ placeId: target })).toEqual(OK)
    expect(emit).toHaveBeenCalledWith('player:travel', { targetVillageId: target })
    expect(travel({ placeId: 'nowhere' })).toEqual({ ok: false, reason: UNKNOWN_PLACE })
    expect(travel([])).toEqual({ ok: false, reason: UNKNOWN_PLACE })
    expect(emit).toHaveBeenCalledTimes(1)
  })

  it('speak sends player:talk or player:speak_to, and refuses an unknown person or while under way', () => {
    expect(speak({})).toEqual(OK)
    expect(emit).toHaveBeenCalledWith('player:talk', {})
    const person = INITIAL_CHARACTERS.find(c => c.locationId === world.player.location)!
    expect(speak({ personId: person.id })).toEqual(OK)
    expect(emit).toHaveBeenCalledWith('player:speak_to', { characterId: person.id })
    expect(speak({ personId: 5 })).toEqual({ ok: false, reason: 'No such person is known to you.' })
    const here = world.villages.find(v => v.id === world.player.location)!
    here.owner = 'player'
    expect(speak({})).toEqual({ ok: false, reason: `You are at ${here.name} — your territory.` })
    world.player.state = 'traveling'
    expect(speak(undefined)).toEqual({ ok: false, reason: UNDER_WAY })
    expect(emit).toHaveBeenCalledTimes(2)
  })

  it('choose_option sends player:choose for an offered reply only', () => {
    expect(chooseOption({ optionId: 'c1' })).toEqual({ ok: false, reason: NO_CONVERSATION })
    vi.mocked(currentNode).mockReturnValue(NODE)
    expect(chooseOption({ optionId: 'c9' })).toEqual({ ok: false, reason: NO_SUCH_REPLY })
    expect(chooseOption({ optionId: 'c1' })).toEqual(OK)
    expect(emit).toHaveBeenCalledWith('player:choose', { choiceId: 'c1' })
    expect(emit).toHaveBeenCalledTimes(1)
  })

  it('set_speed sends game:speed for an offered speed only, and pause sends game:pause', () => {
    expect(setSpeed({ speed: 2 })).toEqual(OK)
    expect(emit).toHaveBeenCalledWith('game:speed', { speed: 2 })
    expect(setSpeed({ speed: 3 })).toEqual({ ok: false, reason: SPEED_NOT_OFFERED })
    expect(setSpeed({ speed: '2' })).toEqual({ ok: false, reason: SPEED_NOT_OFFERED })
    expect(pause()).toEqual(OK)
    expect(emit).toHaveBeenCalledWith('game:pause', { paused: true })
    expect(emit).toHaveBeenCalledTimes(2)
  })

  it('set_speed refuses while the tribute decision holds the clock', () => {
    world.pendingSettlement = buildPendingSettlement(world.tithe, world.player.glass)
    expect(setSpeed({ speed: 2 })).toEqual({ ok: false, reason: TITHE_HOLDS_CLOCK })
    expect(emit).not.toHaveBeenCalled()
  })

  it('wait_for_event sends game:wait, and refuses while the clock is held', () => {
    expect(waitForEvent()).toEqual({ ok: false, reason: CLOCK_HELD })
    world.flags[BRIEFING_COMPLETE_FLAG] = true
    expect(waitForEvent()).toEqual(OK)
    expect(emit).toHaveBeenCalledWith('game:wait', {})
    expect(emit).toHaveBeenCalledTimes(1)
  })

  it('declares one tool per name, none read-only, each answering the closed shape', async () => {
    const defs = actionToolDefs()
    expect(defs.map(d => d.name)).toEqual(Object.values(ACTION_TOOL_NAMES))
    const required = Object.fromEntries(defs.map(d => [d.name, (d.inputSchema as { required: string[] }).required]))
    expect(required).toEqual({
      select_place: ['placeId'], travel: ['placeId'], speak: [], choose_option: ['optionId'], set_speed: ['speed'], pause: [], wait_for_event: [],
    })
    for (const def of defs) {
      expect(def.annotations.readOnlyHint).toBe(false)
      expect(Object.keys(await def.execute({}) as object).sort()).toEqual(['ok', 'reason'])
    }
  })
})
