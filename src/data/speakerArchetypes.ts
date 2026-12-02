// src/data/speakerArchetypes.ts
// Speaker labels that name a kind of person, not one character in
// characters.ts. Dialogue speakers must be a character name or one of these;
// speakers.test.ts enforces it, so a rename cannot leave a line orphaned.

export const SPEAKER_ARCHETYPES: readonly string[] = [
  'Atreides Envoy',
  'Fremen Naib',
  'Harkonnen Overseer',
  'Imperial Legate',
  'Smuggler Baron',
  'Village Elder',
]
