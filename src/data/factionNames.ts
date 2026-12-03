// src/data/factionNames.ts
// Faction id to display name, read from factions.json alone so labels cannot drift from it.

import factionsData from './factions.json'

/** Each faction's display name, keyed by its id. */
export const FACTION_NAMES: Readonly<Record<string, string>> = Object.fromEntries(
  (factionsData as { id: string; name: string }[]).map(f => [f.id, f.name]),
)
