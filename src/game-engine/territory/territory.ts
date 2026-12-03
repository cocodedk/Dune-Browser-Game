// src/game-engine/territory/territory.ts — Territory control (impl/24)

import type { FactionId, Region, RegionId, TerritoryEvent } from '../../types';

// Minimal world view for territory operations
export interface TerritoryWorld {
  regions: Region[];
}

// Capture a region — transfer ownership, spike unrest by 20
export function captureRegion(
  regionId: RegionId,
  newOwner: FactionId,
  world: TerritoryWorld,
): { world: TerritoryWorld; event: TerritoryEvent } {
  const region = world.regions.find(r => r.id === regionId);
  if (!region) throw new Error(`Region not found: ${regionId}`);

  const prevOwner = region.owner;
  const updatedRegion: Region = {
    ...region,
    owner: newOwner,
    unrest: Math.min(100, region.unrest + 20),
  };

  const updatedWorld: TerritoryWorld = {
    ...world,
    regions: world.regions.map(r => (r.id === regionId ? updatedRegion : r)),
  };

  const event: TerritoryEvent = {
    type: 'region_captured',
    regionId,
    newOwner,
    prevOwner,
  };

  return { world: updatedWorld, event };
}

// Glass production per cycle: region.glass * (1 - region.unrest/100) * 0.1
// Returns 0 if unrest >= 80
export function produceGlass(region: Region): number {
  if (region.unrest >= 80) return 0;
  return region.glass * (1 - region.unrest / 100) * 0.1;
}

// If unrest >= 100: region defects — owner loses it (owner becomes null)
// Returns updated world and event (or null if no defection)
export function processRegionDefection(
  region: Region,
  world: TerritoryWorld,
): { world: TerritoryWorld; event: TerritoryEvent | null } {
  if (region.unrest < 100 || region.owner === null) {
    return { world, event: null };
  }

  const fromOwner = region.owner;
  const defectedRegion: Region = { ...region, owner: null, unrest: 50 };

  const updatedWorld: TerritoryWorld = {
    ...world,
    regions: world.regions.map(r => (r.id === region.id ? defectedRegion : r)),
  };

  const event: TerritoryEvent = {
    type: 'region_defected',
    regionId: region.id,
    fromOwner,
  };

  return { world: updatedWorld, event };
}

// Get all regions owned by a faction
export function getFactionRegions(
  factionId: FactionId,
  world: TerritoryWorld,
): Region[] {
  return world.regions.filter(r => r.owner === factionId);
}
