// src/ui/moments.ts
// The three moments that get a sound and a banner (Saltglass S137): a clan
// pledged, the first saltglass delivered, the tithe paid in full.
//
// Read from WORLD STATE, not from event types: the engine reuses one event
// type for several messages ('wreck_pledged' also carries refusals,
// 'tribute_refused' carries every payment band). The engine changes `world`
// in place, so a snapshot keeps numbers, never the object; a different world
// object (New, Load, Continue) starts a fresh baseline and fires nothing.

import { EventBus } from '../EventBus'
import type { MomentKind } from '../audio/momentTones'
import type { WorldState } from '../types'
import { PAID_IN_FULL_FLAG, tithesPaidInFull } from '../game-engine/tithe/settlement'

/** The tithe counter settlementRun.ts raises on a full payment. */
export { PAID_IN_FULL_FLAG }

/** What the banner says for each moment. */
export const MOMENT_BANNER: Readonly<Record<MomentKind, string>> = {
  pledge: 'Clan pledged. Its crew now works for you.',
  delivery: 'Your crew delivered its first saltglass.',
  tithe: 'Tithe paid in full.',
}

export interface MomentSnapshot {
  world: WorldState
  /** Ids of the wrecks pledged to the player. */
  pledged: ReadonlySet<string>
  /** Latched: once seen for this world, it stays true. */
  delivered: boolean
  paidInFull: number
}

/**
 * Whether any glass has been harvested. Only a crew lowers a field's
 * `remaining`, except a fading storm field (bornDay set), which is left out.
 */
function hasDelivered(world: WorldState): boolean {
  return world.glassFields.some(f => f.bornDay === undefined && f.remaining < f.capacity)
}

function snapshot(world: WorldState, prev: MomentSnapshot | null): MomentSnapshot {
  return {
    world,
    pledged: new Set(world.wrecks.filter(w => w.pledgedToPlayer).map(w => w.villageId)),
    delivered: (prev?.world === world && prev.delivered) || hasDelivered(world),
    paidInFull: tithesPaidInFull(world.flags),
  }
}

/** The next snapshot, and the moments that happened since `prev`. */
export function advanceMoments(
  prev: MomentSnapshot | null,
  world: WorldState,
): { snapshot: MomentSnapshot; moments: MomentKind[] } {
  const next = snapshot(world, prev)
  if (!prev || prev.world !== world) return { snapshot: next, moments: [] }
  const moments: MomentKind[] = []
  // Per wreck, not a count: a release in the same update must not hide a pledge.
  if ([...next.pledged].some(id => !prev.pledged.has(id))) moments.push('pledge')
  if (next.delivered && !prev.delivered) moments.push('delivery')
  if (next.paidInFull > prev.paidInFull) moments.push('tithe')
  return { snapshot: next, moments }
}

/** Call `onMoment` for each moment as world updates arrive. Returns the unsubscribe. */
export function watchMoments(onMoment: (kind: MomentKind) => void): () => void {
  let last: MomentSnapshot | null = null
  const onUpdate = ({ state }: { state: WorldState }) => {
    const { snapshot: next, moments } = advanceMoments(last, state)
    last = next
    for (const kind of moments) onMoment(kind)
  }
  EventBus.on('world:updated', onUpdate)
  return () => EventBus.off('world:updated', onUpdate)
}

/** A trust reading tied to the place and the world it was read in. */
export interface TrustReading { world: WorldState; placeId: string; value: number }

/** How much trust rose since `prev`; 0 for a fall, another place or another world. */
export function trustGain(prev: TrustReading | null, next: TrustReading): number {
  if (!prev || prev.world !== next.world || prev.placeId !== next.placeId) return 0
  return Math.max(0, next.value - prev.value)
}
