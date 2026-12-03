// src/data/characters.ts
// Act 1 speaking roster. All characters, roles and writing are original to
// this project.
//
// Each entry earns its place by gating or teaching a system — a character who
// only delivers exposition is content cost with no mechanical return.

import type { Character } from '../game-engine/dialogue/types'

export const INITIAL_CHARACTERS: Character[] = [
  {
    id: 'aurel',
    name: 'Lord Aurel Orrin',
    role: 'Your father, and the Emperor’s reluctant tenant',
    locationId: 'arrakeen',
    recruited: true,
  },
  {
    id: 'brannock',
    name: 'Castellan Brannock',
    role: 'Steward of the household ledger',
    locationId: 'arrakeen',
    recruited: true,
  },
  {
    id: 'venn',
    name: 'Auditor Sable Venn',
    role: 'The Emperor’s envoy, and his patience made flesh',
    locationId: 'arrakeen',
    recruited: false,
  },
  {
    id: 'harrow',
    name: 'Harrow',
    role: 'Leader of the clan at The Tern\'s Keel',
    locationId: 'red_wall_sietch',
    recruited: false,
  },
  {
    id: 'isra',
    name: 'Isra',
    role: 'Desert scout who knows the routes maps forget',
    locationId: 'sietch_tabr',
    recruited: false,
  },
  {
    id: 'wenna',
    name: 'Old Wenna',
    role: 'Keeper of the sietch’s older knowledge',
    locationId: 'sietch_tabr',
    recruited: false,
  },
  {
    id: 'joss',
    name: 'Joss',
    role: 'Young prospector, more confident than accurate',
    locationId: 'hagg',
    recruited: false,
  },
  // --- Act 2 arrivals ------------------------------------------------------
  {
    id: 'rook',
    name: 'Tamsin Rook',
    role: 'Sent to make soldiers of your spice crews',
    locationId: 'arrakeen',
    recruited: false,
  },
  {
    id: 'marr',
    name: 'Surveyor Elio Marr',
    role: 'Planetologist, and inconveniently patient',
    locationId: 'hagg',
    recruited: false,
  },
  {
    id: 'odile',
    name: 'Odile Orrin',
    role: 'Your older sister, and captain of the house guard',
    locationId: 'arrakeen',
    recruited: true,
  },
  // --- Act 3-4 antagonists -------------------------------------------------
  {
    id: 'gorse',
    name: 'Gorse Malvane',
    role: 'Malvane field commander, and proud of the work',
    locationId: 'carthag',
    recruited: false,
  },
  {
    id: 'hesper',
    name: 'Lady Hesper Malvane',
    role: 'Holds Arrakis the way a hand holds a bird',
    locationId: 'carthag',
    recruited: false,
  },
  {
    id: 'varga',
    name: 'Pell Varga',
    role: 'Smuggler, and the only honest price on Arrakis',
    locationId: 'tsimpo',
    recruited: false,
  },
  // --- The far reaches ----------------------------------------------------
  //
  // Pale Cistern and Rakehold had nobody in them at all: a player
  // who travelled there found a place with no one to talk to. These also give
  // the systems added since — worms, ecology, the deep desert — a voice each,
  // so a mechanic can be taught by someone rather than by a tooltip.
  {
    id: 'nima',
    name: 'Nima',
    role: 'Reads the sand, and will tell you what it says for a price',
    locationId: 'cielago_depression',
    recruited: false,
  },
  {
    id: 'ober',
    name: 'Ober',
    role: 'Has ridden makers, and would rather not discuss it',
    locationId: 'cielago_depression',
    recruited: false,
  },
  {
    id: 'dunmore',
    name: 'Overseer Dunmore',
    role: 'Runs the Pale Cistern crews, and counts the dead as wastage',
    locationId: 'imperial_basin',
    recruited: false,
  },
  {
    id: 'dessin',
    name: 'Factor Dessin',
    role: 'Keeps the Guild\u2019s accounts, and no opinions whatever',
    locationId: 'imperial_basin',
    recruited: false,
  },
  {
    id: 'zurrah',
    name: 'Zurrah',
    role: 'Sells water, and hears everything sold with it',
    locationId: 'tsimpo',
    recruited: false,
  },
  {
    id: 'brask',
    name: 'Sergeant Brask',
    role: 'Malvane garrison, and tired enough to be bought',
    locationId: 'carthag',
    recruited: false,
  },
  // Duncan, who in the books is the Atreides sent to live among the Fremen —
  // so he stands at Sixth Bell rather than in the palace, and is the bridge
  // between the two halves of the cast.
  {
    id: 'sorrel',
    name: 'Kit Sorrel',
    role: 'Swordmaster, and the first of you the Fremen trusted',
    locationId: 'wind_pass',
    recruited: true,
  },
]
