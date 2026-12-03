import { world } from './GameState';
import { pushEvent } from './EventSystem';
import type { Village } from '../types';

// The day-boundary player-crediting half of this module (updateVillages,
// collectPlayerGlass) was removed in WP02e (legacy-authority-inventory.md
// category 2; dayRunner.ts's removed LEGACY PRODUCTION SEAM comment): every
// day, village.glass += village.productionRate fed collectPlayerGlass's 10%
// skim straight into world.player.glass, duplicating crew harvest. The
// functions below have live production callers OUTSIDE the day loop
// (TravelSystem.checkTravelArrival, DialogueSystem.applyEffect).

// Check if a loyalty change should flip village ownership.
// Called after any loyalty mutation (dialogue effects, visits).
export function checkOwnershipTransition(village: Village): void {
  if (village.owner === 'pantowns' && village.loyalty >= 60) {
    village.owner = 'player';
    village.status = 'friendly';
    pushEvent('alliance_offer', `🤝 ${village.name} has joined your cause.`);
  } else if (village.owner === 'malvane' && village.loyalty >= 75) {
    // Village defects from Harkonnen through diplomacy
    village.owner = 'player';
    village.status = 'friendly';
    pushEvent('alliance_offer', `🤝 ${village.name} defected from House Malvane — they stand with you!`);
  }
}

// Player visits a village — boost loyalty
export function visitVillage(villageId: string): void {
  const village = world.villages.find(v => v.id === villageId);
  if (!village) return;
  village.loyalty = Math.min(100, village.loyalty + 5);
  checkOwnershipTransition(village);
}
