import { describe, it, expect } from 'vitest'
import { INITIAL_CHARACTERS } from '../characters'
import { SPEAKER_ARCHETYPES } from '../speakerArchetypes'
import { DIALOGUES } from '../dialogues'
import {
  STORY_NODES, BRIEFING_NODES, LEDGER_NODES, REDWALL_TRUST_NODES,
  TABR_DILEMMA_NODES, Q1_DEBRIEF_NODES,
} from '.'
import type { DialogueNode } from '../../types'

/** Every tree DialogueSystem.ts loads at runtime. */
const ALL_NODES: DialogueNode[] = [
  ...Object.values(DIALOGUES).flat(),
  ...STORY_NODES, ...BRIEFING_NODES, ...LEDGER_NODES,
  ...REDWALL_TRUST_NODES, ...TABR_DILEMMA_NODES, ...Q1_DEBRIEF_NODES,
]

/** Speakers that are neither a known name nor an archetype, sorted. */
function unknownSpeakers(
  nodes: DialogueNode[], names: readonly string[], archetypes: readonly string[],
): string[] {
  const known = new Set([...names, ...archetypes])
  return [...new Set(nodes.map((n) => n.speaker))].filter((s) => !known.has(s)).sort()
}

const NAMES = INITIAL_CHARACTERS.map((c) => c.name)

describe('dialogue speakers', () => {
  it('walks a non-empty corpus', () => {
    expect(ALL_NODES.length).toBeGreaterThan(0)
  })

  it('names only characters or known archetypes', () => {
    expect(unknownSpeakers(ALL_NODES, NAMES, SPEAKER_ARCHETYPES)).toEqual([])
  })

  it('fails when a character name changes alone', () => {
    const line: DialogueNode = { id: 'probe', speaker: NAMES[0], text: '', choices: [] }
    const renamed = NAMES.map((n) => (n === NAMES[0] ? `${n} (renamed)` : n))
    expect(unknownSpeakers([line], NAMES, SPEAKER_ARCHETYPES)).toEqual([])
    expect(unknownSpeakers([line], renamed, SPEAKER_ARCHETYPES)).toEqual([NAMES[0]])
  })
})
