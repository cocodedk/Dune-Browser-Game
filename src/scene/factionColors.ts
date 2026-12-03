// src/scene/factionColors.ts
// Faction colours shared by the React UI and the three.js renderer (no three, no React).

import type { FactionId } from '../types'

/** CSS color strings — for React UI components */
export const FACTION_CSS_COLORS: Record<FactionId, string> = {
  player:    '#d4a017',
  malvane: '#c62828',
  clans:    '#1565c0',
  orrin:  '#2e7d32',
  runners: '#6a1b9a',
  company:   '#f57f17',
  pantowns:   '#5a5a5a',
}

/** Faction hex colors — fed directly to THREE.Color */
export const FACTION_HEX_COLORS: Record<FactionId, number> = {
  player:    0xd4a017,
  malvane: 0xc62828,
  clans:    0x1565c0,
  orrin:  0x2e7d32,
  runners: 0x6a1b9a,
  company:   0xf57f17,
  pantowns:   0x5a5a5a,
}

/** Faction single-character abbreviation — for map badges */
export const FACTION_ABBREV: Record<FactionId, string> = {
  player:    '★',
  malvane: 'H',
  clans:    'F',
  orrin:  'A',
  runners: 'S',
  company:   'E',
  pantowns:   '?',
}
