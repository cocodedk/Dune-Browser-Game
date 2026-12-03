import type { SietchState } from '../game-engine/sietch/types'
import { MORALE_NEUTRAL } from '../game-engine/sietch/morale'

/**
 * Seed data for world.sietches — one entry per village id (see
 * GameState.createInitialState), matching data/villages.ts today.
 *
 * `loyalty` is snapshotted from each corresponding village's own `loyalty`
 * value at authoring time: docs/PRD/game-completion/
 * 02-runtime-consolidation.md "Sietches and loyalty" makes SietchState the
 * sole authority for a sietch's loyalty, so this is the one place that
 * authority now starts from. `morale`/`lastVisitedDay`/`giftedThisVisit`/
 * `lastMoraleVisitDay`/`crewIds` are new fields this chunk adds to every
 * entry explicitly, so a fresh campaign never depends on the `?? default`
 * fallback that only pre-existing test fixtures and old saves still need.
 */
function seed(villageId: string, fremenWorkers: number, loyalty: number): SietchState {
  return {
    villageId,
    pledgedToPlayer: false,
    fremenWorkers,
    loyalty,
    morale: MORALE_NEUTRAL,
    lastVisitedDay: 0,
    giftedThisVisit: 0,
    lastMoraleVisitDay: 0,
    crewIds: [],
  }
}

export const INITIAL_SIETCHES: SietchState[] = [
  seed('morrow', 20, 60),
  seed('port_lumen', 30, 35),
  seed('pale_cistern', 40, 55),
  // Canonical-numbers decision (chunk W3d, docs/PRD/game-completion/
  // 03-opening-experience.md Beat 4): dropped from 80 to 55, near enough
  // PLEDGE_THRESHOLD (60, sietch/loyalty.ts) that either of the two
  // substantive story/redwall_trust replies (+5 each — see that tree's own
  // header) closes the gap on its own. 80 let a fresh campaign pledge Red
  // Wall on arrival with no dialogue at all, which is what Beat 4 exists to
  // prevent. Every fixture that pledged red_wall cold at 80 now walks that
  // tree first — see settleCommand.fixtures.test.ts and
  // pledgeCommand.fixtures.test.ts's own playability fixtures.
  seed('terns_keel', 50, 55),
  seed('ninefathom', 25, 40),
  seed('saint_ebba', 60, 45),
  seed('cinderhold', 20, 20),
  seed('rakehold', 15, 30),
  seed('old_ballast', 45, 55),
  seed('hollow_mast', 10, 25),
  seed('brine_well', 25, 30),
  seed('sixth_bell', 35, 48),
  seed('lowmark', 15, 20),
  seed('cormorant', 40, 52),
  seed('stillwater', 6, 20),
  seed('grey_heron', 38, 62),
  seed('long_patience', 30, 40),
  seed('widows_lantern', 22, 70),
  seed('cutters_rest', 12, 15),
]
