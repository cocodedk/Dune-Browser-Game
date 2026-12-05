// src/data/portraits.ts
// What the dialogue portrait slot needs besides the face itself: the id that
// names a speaker's face and PNG slot, and each character's rim colour (the
// border of a user-supplied PNG). The faces live in data/faces; the old
// procedural trait tables were retired once every character had a drawn face.

import { INITIAL_CHARACTERS } from './characters'
import { SPEAKER_ARCHETYPES } from './speakerArchetypes'

/** Character id -> rim colour, the character's single identifying accent. */
export const PORTRAIT_RIMS: Readonly<Record<string, string>> = {
  aurel: '#c9b8e0',
  odile: '#e0b8d4',
  venn: '#9fc4d0',
  brannock: '#c4b89a',
  rook: '#e8b84a',
  marr: '#b8d49a',
  varga: '#d4a017',
  gorse: '#e05a3a',
  hesper: '#c04a5a',
  dunmore: '#d4604a',
  dessin: '#b0bcc8',
  brask: '#c88a5a',
  sorrel: '#7fc48a',
  zurrah: '#e8c06a',
  harrow: '#5aa9c8',
  isra: '#5aa9c8',
  wenna: '#5aa9c8',
  joss: '#7ac4d8',
  nima: '#5aa9c8',
  ober: '#6fbcd4',
}

/** An archetype label as a portrait id: lower case, words joined by hyphens. */
function archetypeId(label: string): string {
  return label.toLowerCase().replace(/\s+/g, '-')
}

/**
 * Speaker name -> portrait id: a character's name gives their character id,
 * an archetype label ("Village Elder") its own id ("village-elder"). The id
 * names the PNG slot, public/assets/portraits/<id>.png (data/userPortrait.ts).
 */
const SPEAKER_PORTRAIT_IDS: ReadonlyMap<string, string> = new Map([
  ...INITIAL_CHARACTERS.map((c): [string, string] => [c.name, c.id]),
  ...SPEAKER_ARCHETYPES.map((a): [string, string] => [a, archetypeId(a)]),
])

/** The portrait id for a dialogue speaker, or undefined for a name nobody has. */
export function portraitIdFor(speaker: string): string | undefined {
  return SPEAKER_PORTRAIT_IDS.get(speaker)
}
