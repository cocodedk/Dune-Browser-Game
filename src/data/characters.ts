// src/data/characters.ts
// Act 1 speaking roster. All characters, roles and writing are original to
// this project.
//
// Each entry earns its place by gating or teaching a system — a character who
// only delivers exposition is content cost with no mechanical return.

import type { Character } from '../game-engine/dialogue/types'

export const INITIAL_CHARACTERS: Character[] = [
  {
    id: 'duke_armand',
    name: 'Lord Aurel Orrin',
    role: 'Your father, and the Emperor’s reluctant tenant',
    locationId: 'arrakeen',
    recruited: true,
  },
  {
    id: 'vell',
    name: 'Castellan Brannock',
    role: 'Steward of the household ledger',
    locationId: 'arrakeen',
    recruited: true,
  },
  {
    id: 'corvin',
    name: 'Auditor Sable Venn',
    role: 'The Emperor’s envoy, and his patience made flesh',
    locationId: 'arrakeen',
    recruited: false,
  },
  {
    id: 'shadir',
    name: 'Harrow',
    role: 'Leader of the sietch at Red Wall',
    locationId: 'red_wall_sietch',
    recruited: false,
  },
  {
    id: 'ysane',
    name: 'Isra',
    role: 'Desert scout who knows the routes maps forget',
    locationId: 'sietch_tabr',
    recruited: false,
  },
  {
    id: 'sova',
    name: 'Old Wenna',
    role: 'Keeper of the sietch’s older knowledge',
    locationId: 'sietch_tabr',
    recruited: false,
  },
  {
    id: 'pell',
    name: 'Joss',
    role: 'Young prospector, more confident than accurate',
    locationId: 'hagg',
    recruited: false,
  },
  // --- Act 2 arrivals ------------------------------------------------------
  {
    id: 'voss',
    name: 'Tamsin Rook',
    role: 'Sent to make soldiers of your spice crews',
    locationId: 'arrakeen',
    recruited: false,
  },
  {
    id: 'vast',
    name: 'Surveyor Elio Marr',
    role: 'Planetologist, and inconveniently patient',
    locationId: 'hagg',
    recruited: false,
  },
  {
    id: 'maren',
    name: 'Odile Orrin',
    role: 'Your mother, and a better politician than your father',
    locationId: 'arrakeen',
    recruited: true,
  },
  // --- Act 3-4 antagonists -------------------------------------------------
  {
    id: 'varn',
    name: 'Gorse Malvane',
    role: 'Harkonnen field commander, and proud of the work',
    locationId: 'carthag',
    recruited: false,
  },
  {
    id: 'baron',
    name: 'Lady Hesper Malvane',
    role: 'Holds Arrakis the way a hand holds a bird',
    locationId: 'carthag',
    recruited: false,
  },
  {
    id: 'meko',
    name: 'Pell Varga',
    role: 'Smuggler, and the only honest price on Arrakis',
    locationId: 'tsimpo',
    recruited: false,
  },
  // --- The far reaches ----------------------------------------------------
  //
  // Imperial Basin and Cielago Depression had nobody in them at all: a player
  // who travelled there found a place with no one to talk to. These also give
  // the systems added since — worms, ecology, the deep desert — a voice each,
  // so a mechanic can be taught by someone rather than by a tooltip.
  {
    id: 'sabiha',
    name: 'Nima',
    role: 'Reads the sand, and will tell you what it says for a price',
    locationId: 'cielago_depression',
    recruited: false,
  },
  {
    id: 'orrin',
    name: 'Ober',
    role: 'Has ridden makers, and would rather not discuss it',
    locationId: 'cielago_depression',
    recruited: false,
  },
  {
    id: 'krail',
    name: 'Overseer Dunmore',
    role: 'Runs the Basin crews, and counts the dead as wastage',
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
    id: 'hallock',
    name: 'Sergeant Brask',
    role: 'Harkonnen garrison, and tired enough to be bought',
    locationId: 'carthag',
    recruited: false,
  },
  // Duncan, who in the books is the Atreides sent to live among the Fremen —
  // so he stands at Sietch Tabr rather than in the palace, and is the bridge
  // between the two halves of the cast.
  {
    id: 'duncan',
    name: 'Kit Sorrel',
    role: 'Swordmaster, and the first of you the Fremen trusted',
    locationId: 'wind_pass',
    recruited: true,
  },
]
