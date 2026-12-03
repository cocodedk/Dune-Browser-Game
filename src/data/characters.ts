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
    role: 'Your father, and the Company’s reluctant tenant',
    locationId: 'port_lumen',
    recruited: true,
  },
  {
    id: 'brannock',
    name: 'Castellan Brannock',
    role: 'Steward of the household ledger',
    locationId: 'port_lumen',
    recruited: true,
  },
  {
    id: 'venn',
    name: 'Auditor Sable Venn',
    role: 'The Company’s envoy, and its patience made flesh',
    locationId: 'port_lumen',
    recruited: false,
  },
  {
    id: 'harrow',
    name: 'Harrow',
    role: 'Leader of the clan at The Tern\'s Keel',
    locationId: 'terns_keel',
    recruited: false,
  },
  {
    id: 'isra',
    name: 'Isra',
    role: 'Desert scout who knows the routes maps forget',
    locationId: 'saint_ebba',
    recruited: false,
  },
  {
    id: 'wenna',
    name: 'Old Wenna',
    role: 'Keeper of the wreck’s older knowledge',
    locationId: 'saint_ebba',
    recruited: false,
  },
  {
    id: 'joss',
    name: 'Joss',
    role: 'Young prospector, more confident than accurate',
    locationId: 'morrow',
    recruited: false,
  },
  // --- Act 2 arrivals ------------------------------------------------------
  {
    id: 'rook',
    name: 'Tamsin Rook',
    role: 'Sent to make soldiers of your saltglass crews',
    locationId: 'port_lumen',
    recruited: false,
  },
  {
    id: 'marr',
    name: 'Surveyor Elio Marr',
    role: 'Planetologist, and inconveniently patient',
    locationId: 'morrow',
    recruited: false,
  },
  {
    id: 'odile',
    name: 'Odile Orrin',
    role: 'Your older sister, and captain of the house guard',
    locationId: 'port_lumen',
    recruited: true,
  },
  // --- Act 3-4 antagonists -------------------------------------------------
  {
    id: 'gorse',
    name: 'Gorse Malvane',
    role: 'Malvane field commander, and proud of the work',
    locationId: 'cinderhold',
    recruited: false,
  },
  {
    id: 'hesper',
    name: 'Lady Hesper Malvane',
    role: 'Holds the salt the way a hand holds a bird',
    locationId: 'cinderhold',
    recruited: false,
  },
  {
    id: 'varga',
    name: 'Pell Varga',
    role: 'Smuggler, and the only honest price on the salt',
    locationId: 'ninefathom',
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
    locationId: 'rakehold',
    recruited: false,
  },
  {
    id: 'ober',
    name: 'Ober',
    role: 'Has ridden makers, and would rather not discuss it',
    locationId: 'rakehold',
    recruited: false,
  },
  {
    id: 'dunmore',
    name: 'Overseer Dunmore',
    role: 'Runs the Pale Cistern crews, and counts the dead as wastage',
    locationId: 'pale_cistern',
    recruited: false,
  },
  {
    id: 'dessin',
    name: 'Factor Dessin',
    role: 'Keeps the Company\u2019s accounts, and no opinions whatever',
    locationId: 'pale_cistern',
    recruited: false,
  },
  {
    id: 'zurrah',
    name: 'Zurrah',
    role: 'Sells water, and hears everything sold with it',
    locationId: 'ninefathom',
    recruited: false,
  },
  {
    id: 'brask',
    name: 'Sergeant Brask',
    role: 'Malvane garrison, and tired enough to be bought',
    locationId: 'cinderhold',
    recruited: false,
  },
  // Duncan, who in the books is the Atreides sent to live among the Fremen —
  // so he stands at Sixth Bell rather than in the palace, and is the bridge
  // between the two halves of the cast.
  {
    id: 'sorrel',
    name: 'Kit Sorrel',
    role: 'Swordmaster, and the first of you the clans trusted',
    locationId: 'sixth_bell',
    recruited: true,
  },
]
