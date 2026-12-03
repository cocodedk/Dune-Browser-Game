import { describe, it, expect } from 'vitest'
import { FACTION_NAMES } from './factionNames'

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
    expect(FACTION_NAMES).toEqual(EXPECTED_NAMES)
  })

  it('carry no old franchise name', () => {
    for (const name of Object.values(FACTION_NAMES)) expect(name).not.toMatch(OLD_NAME_WORDS)
  })
})
