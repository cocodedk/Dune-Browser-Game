import { describe, it, expect } from 'vitest'
import { seedFactionProfiles } from './factionProfiles'

// Saltglass world bible, "Mapping for implementation slices": ids stay, names follow the bible.
const EXPECTED_NAMES: Record<string, string> = {
  harkonnen: 'House Malvane',
  fremen: 'Wreck clans',
  atreides: 'House Orrin',
  smugglers: 'Drift Runners',
  emperor: 'Lumen Charter Company',
}

const OLD_NAME_WORDS = /Harkonnen|Atreides|Fremen|Padishah|Emperor|Smuggler/

describe('faction names shown to players', () => {
  it('match the world bible for every faction id', () => {
    const names = Object.fromEntries(seedFactionProfiles().map(f => [f.id, f.name]))
    expect(names).toEqual(EXPECTED_NAMES)
  })

  it('carry no old franchise name', () => {
    for (const f of seedFactionProfiles()) expect(f.name).not.toMatch(OLD_NAME_WORDS)
  })
})
