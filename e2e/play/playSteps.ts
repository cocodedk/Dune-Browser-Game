// e2e/play/playSteps.ts
// Saltglass S148: the steps the play specs share, each made of WebMCP tool
// calls only (playThroughTools.ts): read describe and the open
// conversation, pick a reply, wait for a decision, travel, and run time on
// while answering whatever the game puts in the way.

import { expect } from '@playwright/test'
import type { Page, TestInfo } from '@playwright/test'
import { act, callTool } from './playThroughTools'

export type Decision =
  | { kind: 'tithe'; due: number; maxPayable: number }
  | { kind: 'pledge'; placeId: string }
  | { kind: 'first_harvest'; crewId: string; fieldId: string }
export interface Describe {
  mode: string; act: string; playerLocation: { id: string } | null; traveling: boolean
  decision: Decision | null; tools: string[]
}
export interface Options { available: boolean; speaker: string | null; text: string | null; options: { id: string; text: string }[] }

/** The briefing replies, in order (data/dialogue/opening-briefing.ts, opening-ledger.ts). */
export const BRIEFING_REPLIES = [
  /understand the numbers first/i, /hear him out/i, /show me the rest/i,
  /what it becomes/i, /we are short/i, /closes it/i, /go earn one/i,
]
/** The fastest speed the status bar offers. */
export const FAST_SPEED = 5
const HOP_TIMEOUT_MS = 30000
/** How often a run-time loop looks again. */
const LOOP_INTERVAL_MS = 1000

export const describe = (page: Page) => callTool<Describe>(page, 'describe')
export const conversation = (page: Page) => callTool<Options>(page, 'conversation_options')

export async function shot(page: Page, info: TestInfo, step: string): Promise<void> {
  await page.screenshot({ path: info.outputPath(`${step}.png`) })
}

/** Waits for the reply that matches, picks it with choose_option and returns the line it answered. */
export async function reply(page: Page, wanted: RegExp): Promise<Options> {
  const seen: { line?: Options; optionId?: string } = {}
  await expect.poll(async () => {
    seen.line = await conversation(page)
    seen.optionId = seen.line.options.find(o => wanted.test(o.text))?.id
    return seen.optionId !== undefined
  }, { message: `no reply matching ${wanted}` }).toBe(true)
  await act(page, 'choose_option', { optionId: seen.optionId })
  return seen.line as Options
}

/** Waits until describe offers a decision of `kind` and returns it. */
export async function decision<K extends Decision['kind']>(page: Page, kind: K, timeout?: number): Promise<Extract<Decision, { kind: K }>> {
  let seen: Describe | undefined
  await expect.poll(async () => {
    seen = await describe(page)
    return seen.decision?.kind
  }, { timeout, message: `no ${kind} decision` }).toBe(kind)
  return seen?.decision as Extract<Decision, { kind: K }>
}

/** Travels to a place and waits until describe says the player stands there. */
export async function travelTo(page: Page, placeId: string): Promise<void> {
  await act(page, 'travel', { placeId })
  await expect.poll(async () => {
    const now = await describe(page)
    return !now.traveling && now.playerLocation?.id === placeId
  }, { timeout: HOP_TIMEOUT_MS, message: `never reached ${placeId}` }).toBe(true)
}

/** Pays a waiting tithe in full; a tithe the stock cannot cover fails here, not minutes later. */
export async function payInFull(page: Page, tithe: Extract<Decision, { kind: 'tithe' }>): Promise<void> {
  expect(tithe.maxPayable, 'the stock cannot pay this tithe in full').toBe(tithe.due)
  await act(page, 'pay_tithe', { amount: tithe.maxPayable })
}

/** How a tithe that falls due is paid: in full (act 1 counts only full ones) or as far as the stock goes. */
export type TithePolicy = 'full' | 'stock'

/**
 * Runs game time with wait_for_event until `done` holds, paying each tithe
 * by `policy` and closing any conversation that opens with its first reply.
 */
export async function advanceUntil(page: Page, done: () => Promise<boolean>, what: string, timeout: number, policy: TithePolicy = 'full'): Promise<void> {
  let last: Describe | undefined
  try {
    await expect.poll(async () => {
      if (await done()) return true
      last = await describe(page)
      if (last.decision?.kind === 'tithe') await payTithe(page, last.decision, policy)
      else if (last.mode === 'conversation') await closeConversation(page)
      else await callTool(page, 'wait_for_event')
      return false
    }, { timeout, intervals: [LOOP_INTERVAL_MS] }).toBe(true)
  } catch (error) {
    throw new Error(`never ${what}; last describe: ${JSON.stringify(last)}`, { cause: error })
  }
}

async function payTithe(page: Page, tithe: Extract<Decision, { kind: 'tithe' }>, policy: TithePolicy): Promise<void> {
  if (policy === 'full') await payInFull(page, tithe)
  else await act(page, 'pay_tithe', { amount: tithe.maxPayable })
}

/** Travels to a place while time runs on, paying any tithe that falls due on the way; already there, it does nothing. */
export async function journey(page: Page, placeId: string, timeout: number, policy: TithePolicy = 'full'): Promise<void> {
  const here = async () => {
    const now = await describe(page)
    return !now.traveling && now.playerLocation?.id === placeId
  }
  if (await here()) return
  await act(page, 'travel', { placeId })
  await advanceUntil(page, here, `reached ${placeId}`, timeout, policy)
}

/** Picks the first reply until the conversation closes. */
export async function closeConversation(page: Page): Promise<void> {
  await expect.poll(async () => {
    const line = await conversation(page)
    if (!line.available) return true
    if (line.options[0]) await act(page, 'choose_option', { optionId: line.options[0].id })
    return false
  }, { message: 'the conversation never closed' }).toBe(true)
}

/** Gifts the clan where the player stands until describe offers its pledge, then pledges; a tithe that falls due meanwhile is paid. */
export async function giftAndPledge(page: Page): Promise<void> {
  for (let now = await describe(page); now.decision?.kind !== 'pledge'; now = await describe(page)) {
    if (now.decision?.kind === 'tithe') await payInFull(page, now.decision)
    else await act(page, 'gift')
  }
  await act(page, 'pledge')
}
