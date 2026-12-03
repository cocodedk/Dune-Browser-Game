import type { FactionId } from '../types';

export type PortraitKey =
  | 'elder'
  | 'harkonnen'
  | 'fremen_naib'
  | 'atreides_envoy'
  | 'smuggler_baron'
  | 'imperial_legate'
  | 'neutral_elder';

export const DIALOGUE_PORTRAITS: Record<string, PortraitKey> = {
  village_leader: 'elder',
  harkonnen_stronghold: 'harkonnen',
  fremen_sietch: 'fremen_naib',
  atreides_embassy: 'atreides_envoy',
  smuggler_outpost: 'smuggler_baron',
  emperor_delegation: 'imperial_legate',
  neutral_settlement: 'neutral_elder',
};

export const PORTRAIT_ASSETS: Record<PortraitKey, string> = {
  elder: 'portraits/elder',
  harkonnen: 'portraits/harkonnen',
  fremen_naib: 'portraits/fremen_naib',
  atreides_envoy: 'portraits/atreides_envoy',
  smuggler_baron: 'portraits/smuggler_baron',
  imperial_legate: 'portraits/imperial_legate',
  neutral_elder: 'portraits/neutral_elder',
};

export const PORTRAIT_FACTION: Record<PortraitKey, FactionId> = {
  elder: 'pantowns',
  harkonnen: 'malvane',
  fremen_naib: 'clans',
  atreides_envoy: 'orrin',
  smuggler_baron: 'runners',
  imperial_legate: 'company',
  neutral_elder: 'pantowns',
};

export function getPortraitKey(treeId: string): PortraitKey | undefined {
  return DIALOGUE_PORTRAITS[treeId];
}