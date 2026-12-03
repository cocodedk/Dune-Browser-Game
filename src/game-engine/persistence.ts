import type { WorldState } from '../types';
import { toCanonicalState } from './state/canonical';
import { SCHEMA_VERSION } from './state/schema';
import type { CanonicalSaveEnvelope, StoredSave } from './state/schema';
import { seedFactionProfiles } from '../data/factionProfiles';
import { writeRaw, readRaw, deleteRaw } from './saveStore';
import { DAY_SECONDS } from './TimeSystem';

/**
 * Build the on-disk envelope from live world state: the canonical campaign
 * shape (state/canonical.ts), plus schema version and save time. `savedAt`
 * is display metadata only, never read by the simulation.
 */
function toEnvelope(world: WorldState): CanonicalSaveEnvelope {
  return { version: SCHEMA_VERSION, savedAt: Date.now(), state: toCanonicalState(world) };
}

/**
 * The stored campaign state, or null when the save is not this build's
 * shape. There is no migration (S33): any version other than the current
 * one, a missing version included, reads as no save.
 */
function readState(save: StoredSave | undefined): WorldState | null {
  if (!save || save.version !== SCHEMA_VERSION) return null;
  const state = save.state as WorldState | null;
  if (!state || typeof state !== 'object') return null;
  if (!Array.isArray(state.villages) || !state.player) return null;
  return state;
}

/**
 * Turn a stored envelope into a loadable WorldState, or null for no save.
 * Derived values are rebuilt, never trusted from disk: `goalAchieved` from
 * `ending`, `factionProfiles` from the static seed, and `paused` forced
 * to false so a save taken mid-pause never restores frozen.
 */
export function fromEnvelope(save: StoredSave | undefined): WorldState | null {
  const state = readState(save);
  if (!state) return null;
  return {
    ...state,
    goalAchieved: state.ending !== null,
    pendingSettlement: state.pendingSettlement ?? null,
    factionProfiles: seedFactionProfiles(),
    paused: false,
  };
}

export async function saveGame(world: WorldState): Promise<void> {
  // Autosave is IO, not rules: sim/runner.ts drives this headlessly, with
  // no IndexedDB — no-op rather than reject, so handlers need no fork.
  if (typeof indexedDB === 'undefined') return;
  await writeRaw(toEnvelope(world));
}

/** The in-game load: a save that cannot be read is no save. The title
 * screen's probeSave below keeps the corrupt/absent split so it can say so. */
export async function loadGame(): Promise<WorldState | null> {
  return fromEnvelope((await readRaw()) as StoredSave | undefined);
}

/** What the title screen needs to know about the one rolling save. A save
 * that is present but unreadable is 'corrupt', never silently 'absent'. */
export type SaveProbe =
  | { status: 'absent' }
  | { status: 'corrupt' }
  | { status: 'valid'; savedAt: number; day: number }

/** Pure classification of a raw envelope, so the title's tests need no
 * database. A non-numeric `savedAt` is corrupt, so NaN never reaches the
 * title's "Nd ago" text. */
export function classifySave(raw: StoredSave | undefined): SaveProbe {
  if (!raw) return { status: 'absent' };
  const state = readState(raw);
  if (!state) return { status: 'corrupt' };
  if (typeof raw.savedAt !== 'number' || !Number.isFinite(raw.savedAt)) return { status: 'corrupt' };
  // lastProcessedDay is null before the first day boundary; fall back to
  // elapsed time then.
  const day = state.lastProcessedDay ?? Math.floor(state.time / DAY_SECONDS);
  return { status: 'valid', savedAt: raw.savedAt, day };
}

/** Read the rolling save and classify it, without installing it as live
 * world state: a title-screen probe must not start a campaign. */
export async function probeSave(): Promise<SaveProbe> {
  return classifySave((await readRaw()) as StoredSave | undefined);
}

export function deleteSave(): Promise<void> {
  return deleteRaw();
}

/**
 * IndexedDB-free stand-ins for saveGame/loadGame, built on the same
 * toEnvelope/fromEnvelope logic. Used by tests and sim/runner.ts's reload seam.
 */
export function serializeWorld(w: WorldState): string {
  return JSON.stringify(toEnvelope(w));
}

export function deserializeWorld(json: string): WorldState {
  const world = fromEnvelope(JSON.parse(json) as StoredSave);
  if (!world) throw new Error('deserializeWorld: save is not the current version');
  return world;
}
