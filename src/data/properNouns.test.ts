// src/data/properNouns.test.ts
// S123: no Dune proper noun in text a player can see. Scans the exported
// dialogue trees, the character roster and the objective copy at runtime, so
// strings split across source lines are checked whole. Ids, flag keys and
// comments are out of scope and not scanned.
import { describe, it, expect } from 'vitest'
import { DIALOGUES } from './dialogues'
import {
  STORY_NODES, BRIEFING_NODES, LEDGER_NODES, REDWALL_TRUST_NODES,
  TABR_DILEMMA_NODES, Q1_DEBRIEF_NODES,
} from './dialogue'
import { INITIAL_CHARACTERS } from './characters'
import { OBJECTIVE_COPY, PANEL_LABELS, POST_OPENING_PLACEHOLDER, TRUST_MET_COPY } from '../ui/objectiveCopy'
import type { DialogueNode } from '../types'

/** S123's and S130's listed nouns; each is replaced by a world-bible name or a plain word. */
const DUNE_NOUNS = new RegExp('\\b(' + [
  'Thufir', 'Stilgar', 'Atreides', 'Fremen', 'Sardaukar', 'Duke', 'Emperor', 'Arrakis',
  'Harkonnens?', 'Imperial', 'Imperium', 'Empire', 'Kaitain', 'Giedi Prime', 'heighliners?',
  'Shai-Hulud', 'Usul', 'Baron', 'Guild',
].join('|') + ')\\b', 'i')

const TREES: DialogueNode[][] = [
  ...Object.values(DIALOGUES), STORY_NODES, BRIEFING_NODES, LEDGER_NODES,
  REDWALL_TRUST_NODES, TABR_DILEMMA_NODES, Q1_DEBRIEF_NODES,
]

function dialogueStrings(): string[] {
  return TREES.flat().flatMap(node => [
    node.speaker, node.text, ...node.choices.map(choice => choice.text),
  ])
}

function copyStrings(): string[] {
  const roster = INITIAL_CHARACTERS.flatMap(c => [c.name, c.role])
  const objectives = [...Object.values(OBJECTIVE_COPY), TRUST_MET_COPY].flatMap(o => [o.title, ...(o.substeps ?? []), o.why])
  return [...roster, ...objectives, ...Object.values(PANEL_LABELS), POST_OPENING_PLACEHOLDER]
}

describe('proper nouns in visible text', () => {
  it('scans a non-trivial corpus', () => {
    expect(dialogueStrings().length).toBeGreaterThan(300)
    expect(copyStrings().length).toBeGreaterThan(40)
  })

  it('keeps every listed Dune noun out of dialogue', () => {
    expect(dialogueStrings().filter(s => DUNE_NOUNS.test(s))).toEqual([])
  })

  it('keeps every listed Dune noun out of roster and objective copy', () => {
    expect(copyStrings().filter(s => DUNE_NOUNS.test(s))).toEqual([])
  })
})
