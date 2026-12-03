// src/ui/webmcp/tradeTool.ts
// The WebMCP trade tool (Saltglass S133c): opens the market at the
// smuggler's den, as the Trade spot does, and buys one item when given its
// kind, as a Buy button does. A refusal is read first from the same check
// the buy command runs (marketOps.ts's checkBuy), in the game's own words.

import { EventBus } from '../../EventBus'
import { world } from '../../game-engine/GameState'
import { marketDisclosed } from '../../game-engine/acts/openingDisclosure'
import { checkBuy, marketContext } from '../../game-engine/economy/marketOps'
import { availableStock, MARKET_STOCK, purchaseRefusalMessage } from '../../game-engine/market/market'
import type { EquipmentKind } from '../../game-engine/troops/types'
import type { ToolDef } from './registerTools'
import { OK, actionTool, refused, text, type ActionAnswer } from './actionTools'

export const TRADE_TOOL_NAME = 'trade'
/** The player state in which the market shows (MarketPanel.tsx's atDen). */
const IDLE_STATE = 'idle'

/** One item the market offers now. */
export interface StockItem { item: EquipmentKind; label: string; price: number }

/** The trade tool's answer: ok or refused, plus what the market offers (empty away from it). */
export interface TradeAnswer extends ActionAnswer { stock: StockItem[] }

/** Opens the market and, with an item kind, buys one. */
export function trade(input: unknown): TradeAnswer {
  if (!marketDisclosed(world) || world.player.state !== IDLE_STATE) {
    return { ...refused(purchaseRefusalMessage('not-at-market')), stock: [] }
  }
  const stock = availableStock(marketContext()).map(i => ({ item: i.kind, label: i.label, price: i.price }))
  EventBus.emit('scene:open_market')
  const kind = text(input, 'item')
  if (kind === '') return { ...OK, stock }
  // An unknown kind is refused by checkPurchase itself ('unknown-item').
  const check = checkBuy(kind as EquipmentKind)
  if (!check.ok) return { ...refused(purchaseRefusalMessage(check.reason)), stock }
  EventBus.emit('player:buy_equipment', { kind: check.item.kind })
  return { ...OK, stock }
}

/** The trade tool, ready for registerTools.ts. */
export function tradeToolDef(): ToolDef {
  const item = {
    type: 'string',
    enum: MARKET_STOCK.map(i => i.kind),
    description: 'Optional item to buy, from the stock this tool answers.',
  }
  return actionTool(TRADE_TOOL_NAME,
    'At the smuggler\'s den, opens the market as the Trade spot does and lists its stock with prices; given an item, also buys one, as its Buy button does. Refused anywhere else.',
    { item }, trade)
}
