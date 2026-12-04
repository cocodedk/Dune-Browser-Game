// e2e/play/playThroughTools.ts
// Saltglass S115: play scripts drive the game only through its WebMCP tools
// (document.modelContext, Chrome's testing API: getTools / executeTool).
// listTools reports every expected tool the registry does not list as
// not-proved; callTool refuses a tool that is not listed the same way.

import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

/** What listTools found: the names getTools() lists and the expected ones it does not. */
export interface ToolListing { listed: string[]; notProved: string[] }

/** An action tool's answer (src/ui/webmcp/actionTools.ts). */
export interface ActionAnswer { ok: boolean; reason: string | null }

type Registry = {
  getTools(): Promise<{ name: string }[]>
  executeTool(tool: unknown, input: unknown): Promise<string>
}

/** Polls getTools() until every expected name is listed or the wait ends. */
export async function listTools(page: Page, expected: readonly string[]): Promise<ToolListing> {
  let listed: string[] = []
  await expect.poll(async () => {
    listed = await page.evaluate(async () => {
      const registry = (document as unknown as { modelContext?: Registry }).modelContext
      return registry ? (await registry.getTools()).map(t => t.name) : []
    })
    return expected.every(n => listed.includes(n))
  }).toBe(true).catch(() => {})
  return { listed, notProved: expected.filter(n => !listed.includes(n)) }
}

/** Calls one tool by name with an input object and parses its JSON answer. */
export async function callTool<T>(page: Page, name: string, input: object = {}): Promise<T> {
  const answer = await page.evaluate(async ({ toolName, toolInput }) => {
    const registry = (document as unknown as { modelContext?: Registry }).modelContext
    const tool = registry && (await registry.getTools()).find(t => t.name === toolName)
    if (!registry || !tool) return null
    return registry.executeTool(tool, toolInput)
  }, { toolName: name, toolInput: input })
  if (answer === null) throw new Error(`not proved: ${name} is not listed by getTools`)
  return JSON.parse(answer) as T
}

/** Calls an action tool and fails at once, with the game's reason, if it refuses. */
export async function act(page: Page, name: string, input: object = {}): Promise<void> {
  const answer = await callTool<ActionAnswer>(page, name, input)
  expect({ ok: answer.ok, reason: answer.reason }, `${name} ${JSON.stringify(input)} refused: ${answer.reason}`)
    .toEqual({ ok: true, reason: null })
}
