import { describe, it, expect, beforeEach, vi } from 'vitest';
import { chooseDialogue, startDialogue } from './DialogueSystem';
import { world, setWorld, createInitialState } from './GameState';
import { STORY_TREE_ID } from '../data/dialogue';

vi.mock('../EventBus', () => ({
  EventBus: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}));

// "DialogueSystem: reputation dispatch" describe block removed in WP02e
// (legacy-authority-inventory.md category 1's `DialogueSystem.ts:97-101`
// WP01-audit-residue row, cross-referenced from category 6): applyEffect no
// longer reads effect.reputationAction or writes world.factionProfiles —
// see DialogueSystem.ts's applyEffect header comment. The authored
// reputationAction data (offer_help, demand_spice, hk_trade,
// swear_protection, ...) stays in src/data/ untouched; it is simply no
// longer read by anything, like every other authored dialogue effect that
// duplicated a retired system before WP01/WP02.

describe('DialogueSystem: ritual effect', () => {
  beforeEach(() => {
    setWorld(createInitialState());
  });

  it('raises player.prescience and sets ritual.count on a successful ritual', () => {
    // Fresh state is act1 with prescience 0 — checkGrant's Awareness branch
    // grants unconditionally there, so "Do it." should succeed outright.
    startDialogue(STORY_TREE_ID, world.villages[0].id, 'sova_ritual_root');
    chooseDialogue('sova_r1');

    expect(world.player.prescience).toBe(1);
    expect(world.flags['ritual.count']).toBe(1);
  });

  it('leaves ritual.count unchanged when a repeat ritual is refused', () => {
    startDialogue(STORY_TREE_ID, world.villages[0].id, 'sova_ritual_root');
    chooseDialogue('sova_r1'); // grants Awareness: prescience 0 -> 1

    // Still act1: the next grant would be Farspeech, which checkGrant
    // refuses with 'wrong-act' until act2+ regardless of charisma. A
    // refusal must not also spend one of the three ritual uses.
    startDialogue(STORY_TREE_ID, world.villages[0].id, 'sova_ritual_root');
    chooseDialogue('sova_r1');

    expect(world.player.prescience).toBe(1);
    expect(world.flags['ritual.count']).toBe(1);
  });
});