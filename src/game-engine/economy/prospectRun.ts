// src/game-engine/economy/prospectRun.ts
// One day of prospecting for new glass fields.

/** Finds already made in a region, tracked on flags so it survives saves. */
function regionFinds(regionId: string): number {
  const value = world.flags[`finds.${regionId}`]
  return typeof value === 'number' ? value : 0
}

/** Prospecting crew-days since the last wreck find, on flags so it survives saves. */
function daysWithoutWreck(): number {
  const value = world.flags[DAYS_WITHOUT_WRECK_FLAG]
  return typeof value === 'number' ? value : 0
}

import { world } from '../GameState'
import { pushEvent } from '../EventSystem'
import {
  findChance, resolveFind, regionExhausted, findMessage, wreckDue, CACHE_GLASS, DAYS_WITHOUT_WRECK_FLAG,
} from '../troops/prospect'
import { nextFind, siteYield } from '../desert/sites'
import type { RngService } from '../rng/rng'
import type { FindOutcome } from '../troops/prospect'
import { SOURCE_HEIGHT, SOURCE_WIDTH } from '../../data/mapSize'

/**
 * A found field lies this far (source units) from its region's place, so its
 * map icon stands clear. Beyond the authored opening pans (Saint Ebba's 41,
 * the Tern's Keel's 63), so the nearest-field recommendation from those
 * places still names the rich opening pan, as it did before finds had a spot.
 */
const FOUND_FIELD_DISTANCE = 80
/** Each further find in a region turns by the golden angle, so icons never stack. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

/** Where a region's `nth` found field lies: round its place, or round the map's middle if it has none. */
function foundFieldPosition(regionId: string, nth: number): { x: number; y: number } {
  const place = world.villages.find(v => v.regionId === regionId)
  const centre = place?.position ?? { x: SOURCE_WIDTH / 2, y: SOURCE_HEIGHT / 2 }
  const angle = nth * GOLDEN_ANGLE
  return {
    x: centre.x + Math.cos(angle) * FOUND_FIELD_DISTANCE,
    y: centre.y + Math.sin(angle) * FOUND_FIELD_DISTANCE,
  }
}

/**
 * How far a crew can range, in days.
 *
 * On foot the deep desert is out of reach entirely; a skiff is what opens
 * it. That is the point of the vehicle, and the reason the far side of the
 * planet is worth anything.
 */
function prospectRange(hasSkiff: boolean): number {
  return hasSkiff ? 7 : 2
}

/**
 * A prospecting crew's chance of turning up something out in the deep desert
 * rather than another field in the settled regions.
 */
const DEEP_DESERT_CHANCE = 0.18

/**
 * Run one day of prospecting for every crew out looking.
 *
 * `rng` is the day's one seeded service instance (see dayRunner.ts's
 * header); the rules themselves take injected rolls so they stay
 * deterministic under test.
 */
export function runProspectDay(rng: RngService): void {
  revealDesertSite(rng)
  for (const group of world.troopGroups) {
    if (group.task !== 'prospect') continue
    if (group.changeoverDaysLeft > 0) continue

    const regionId = group.taskTargetId ?? group.locationId
    const dryDays = daysWithoutWreck()
    world.flags[DAYS_WITHOUT_WRECK_FLAG] = dryDays + 1
    const hiddenClan = world.villages.find(v => !v.discovered && v.owner === 'clans')
    // A due wreck is outside the region cap, so a closed region still yields it.
    const due = world.act === 'act1' && wreckDue(dryDays) && hiddenClan !== undefined
    if (!due && regionExhausted(regionFinds(regionId))) continue

    const region = world.regions.find(r => r.id === regionId)
    const richness = region?.glass ?? 30

    const chance = findChance(group.skills.prospect, richness, false)
    const rolled = resolveFind(chance, rng.next(), rng.next(), richness)
    if (rolled.kind === 'nothing') continue
    const outcome: FindOutcome = due ? { kind: 'wreck' } : rolled

    // A wreck find reveals a hidden place: clan-owned (pledgeable) ones first,
    // then any other in list order, so every hidden place stays findable.
    // With none left it is no find at all, so no count and no message.
    const hidden = hiddenClan ?? world.villages.find(v => !v.discovered)
    if (outcome.kind === 'wreck' && !hidden) continue

    if (outcome.kind !== 'wreck') world.flags[`finds.${regionId}`] = regionFinds(regionId) + 1

    if (outcome.kind === 'field' && outcome.density) {
      const capacity = outcome.density * 8
      world.glassFields.push({
        id: `field_found_${regionId}_${world.glassFields.length}`,
        regionId,
        position: foundFieldPosition(regionId, world.glassFields.filter(f => f.regionId === regionId).length),
        discovered: true,
        density: outcome.density,
        capacity,
        remaining: capacity,
      })
    } else if (outcome.kind === 'skill' && outcome.skillGain) {
      group.skills.prospect += outcome.skillGain
    } else if (outcome.kind === 'cache') {
      world.player.glass += CACHE_GLASS
    } else if (outcome.kind === 'wreck') {
      // The main non-dialogue discovery path.
      hidden!.discovered = true
      world.flags[DAYS_WITHOUT_WRECK_FLAG] = 0
    }

    pushEvent('wreck_task_assigned', findMessage(outcome))
  }
}


/**
 * Sometimes a prospecting crew comes back with a location instead of a field.
 *
 * Rolls come from the day's seeded rng at this mutation layer; the rules
 * stay pure.
 */
function revealDesertSite(rng: RngService): void {
  const crews = world.troopGroups.filter(
    g => g.task === 'prospect' && g.changeoverDaysLeft === 0,
  )
  if (crews.length === 0) return
  if (rng.next() >= DEEP_DESERT_CHANCE) return

  const hasSkiff = world.equipment.some(
    e => crews.some(c => c.id === e.groupId) &&
         (e.kind === 'skiff' || e.kind === 'dragonfly'),
  )

  const site = nextFind(world.desertSites, prospectRange(hasSkiff), rng.next())
  if (!site) return

  const index = world.desertSites.findIndex(s => s.id === site.id)
  world.desertSites[index] = { ...site, discovered: true }
  pushEvent('village_selected', siteYield(site.kind).message)
}
