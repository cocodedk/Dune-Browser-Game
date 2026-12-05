import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { EventBus } from '../../EventBus'
import { world, setWorld, createInitialState } from '../../game-engine/GameState'
import { BULB_CACHE_PRICE, availableStock, purchaseRefusalMessage } from '../../game-engine/market/market'
import { marketContext } from '../../game-engine/economy/marketOps'
import { TRADE_TOOL_NAME, trade, tradeToolDef } from './tradeTool'

const keys = (o: object): string[] => Object.keys(o).sort()
const CHEAP_ITEM = 'krys'
const DEAR_ITEM = 'harvester'
const BULB_CACHE = 'bulb_cache'

function atDen(): void {
  world.player.location = world.villages.find(v => v.kind === 'smuggler_den')!.id
}

describe('WebMCP trade tool', () => {
  let emit: ReturnType<typeof vi.spyOn>
  beforeEach(() => {
    setWorld(createInitialState())
    emit = vi.spyOn(EventBus, 'emit')
  })
  afterEach(() => { emit.mockRestore() })

  it('is refused away from the den, with no stock and nothing sent', () => {
    expect(trade({})).toEqual({ ok: false, reason: purchaseRefusalMessage('not-at-market'), stock: [] })
    atDen()
    world.player.state = 'traveling'
    expect(trade({}).ok).toBe(false)
    expect(emit).not.toHaveBeenCalled()
  })

  it('at the den opens the market and answers the stock in a closed shape', () => {
    atDen()
    const answer = trade(undefined)
    expect(keys(answer)).toEqual(['ok', 'reason', 'stock'])
    expect(answer.ok).toBe(true)
    expect(answer.stock.map(s => s.item)).toEqual(availableStock(marketContext()).map(i => i.kind))
    for (const item of answer.stock) expect(keys(item)).toEqual(['item', 'label', 'price'])
    expect(emit).toHaveBeenCalledWith('scene:open_market')
    expect(emit).not.toHaveBeenCalledWith('player:buy_equipment', expect.anything())
  })

  it('buys an affordable item as its Buy button does', () => {
    atDen()
    expect(trade({ item: CHEAP_ITEM }).ok).toBe(true)
    expect(emit).toHaveBeenCalledWith('player:buy_equipment', { kind: CHEAP_ITEM })
  })

  it('refuses an item it cannot afford or does not sell, in the game\'s words', () => {
    atDen()
    world.player.glass = 0
    expect(trade({ item: DEAR_ITEM })).toMatchObject({ ok: false, reason: purchaseRefusalMessage('cannot-afford') })
    expect(trade({ item: 'moon' })).toMatchObject({ ok: false, reason: purchaseRefusalMessage('unknown-item') })
    expect(emit).not.toHaveBeenCalledWith('player:buy_equipment', expect.anything())
  })

  it('lists and sells the bulb cache from act 2, not before', () => {
    atDen()
    expect(trade({}).stock.map(s => s.item)).not.toContain(BULB_CACHE)
    world.act = 'act2'
    expect(trade({}).stock).toContainEqual({ item: BULB_CACHE, label: 'Bulb cache', price: BULB_CACHE_PRICE })
    expect(trade({ item: BULB_CACHE }).ok).toBe(true)
    expect(emit).toHaveBeenCalledWith('player:buy_equipment', { kind: BULB_CACHE })
  })

  it('declares an action tool with an optional item', () => {
    const def = tradeToolDef()
    expect(def.name).toBe(TRADE_TOOL_NAME)
    expect(def.annotations.readOnlyHint).toBe(false)
    expect(def.inputSchema).toMatchObject({ required: [] })
  })
})
