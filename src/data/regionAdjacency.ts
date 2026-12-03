// src/data/regionAdjacency.ts
// Which regions border which. Authored rather than derived from geometry so
// the designer controls connectivity — Arrakis is not a Voronoi diagram, and
// the shape of the map is a pacing decision.
//
// Adjacency is used to gate travel: without a long-range ornithopter the
// player may only reach the current region and its neighbours.

export const REGION_ADJACENCY: Readonly<Record<string, readonly string[]>> = {
  // Southern sietch country — where the player starts.
  saint_ebba: ['terns_keel', 'rakehold', 'ninefathom', 'old_ballast'],
  terns_keel: ['saint_ebba', 'morrow', 'ninefathom', 'brine_well'],
  rakehold: ['saint_ebba', 'ninefathom', 'cinderhold', 'hollow_mast'],

  // The central corridor, linking south to north.
  ninefathom: ['saint_ebba', 'terns_keel', 'rakehold', 'port_lumen'],
  port_lumen: ['ninefathom', 'morrow', 'cinderhold', 'pale_cistern', 'lowmark'],

  // Northern holdings.
  morrow: ['terns_keel', 'port_lumen', 'sixth_bell'],
  cinderhold: ['rakehold', 'port_lumen', 'pale_cistern'],
  pale_cistern: ['port_lumen', 'cinderhold', 'cormorant'],

  // The wider map. Deliberately a ring around the old core rather than a
  // second cluster off to one side: every new region is one step from
  // somewhere the player already knows, so the map grows outward from where
  // they are standing instead of appearing whole.
  old_ballast: ['saint_ebba', 'hollow_mast', 'brine_well', 'widows_lantern'],
  hollow_mast: ['old_ballast', 'rakehold'],
  brine_well: ['old_ballast', 'terns_keel', 'sixth_bell', 'cutters_rest'],
  sixth_bell: ['brine_well', 'morrow', 'lowmark'],
  lowmark: ['sixth_bell', 'port_lumen', 'cormorant'],
  cormorant: ['lowmark', 'pale_cistern', 'stillwater'],

  // The far side. Longitude wraps, so this closes the ring: travelling east
  // from the Cormorant or west from Old Ballast both eventually arrive here, and the
  // map stops being a rectangle with edges.
  stillwater: ['cormorant', 'grey_heron', 'long_patience'],
  grey_heron: ['stillwater', 'long_patience', 'cutters_rest'],
  long_patience: ['stillwater', 'grey_heron', 'widows_lantern'],
  widows_lantern: ['long_patience', 'cutters_rest', 'old_ballast'],
  cutters_rest: ['grey_heron', 'widows_lantern', 'brine_well'],
}
