// src/ui/actTwoObjectiveCopy.ts
// Saltglass SA7: the words the objective banner shows for each act 2 step
// (actTwoObjective.ts chooses the step). Title plus at most two lines, as
// for act 1, and the banner's progress row where a number moves.

import type { ActTwoStep, PlantCrew } from './actTwoObjective'
import type { ObjectiveProgress, ObjectiveTargetHint } from '../game-engine/acts/openingObjectives'
import { ACT2_CHARISMA, ACT2_REGION_WATER } from '../game-engine/acts/transitions'
import { TEAM_SIZE } from '../game-engine/theReturn/theReturn'
import { CHARISMA_PER_TITHE } from '../game-engine/wreck/loyalty'
import { PARTIAL_PAYMENT_FRACTION } from '../game-engine/tithe/tithe'
import { fieldDisplayName } from '../game-engine/troops/fieldDisplayName'
import type { ActOneBanner } from './actOneObjectiveCopy'

export interface ActTwoBanner extends ActOneBanner {
  /** The number that moves toward this step's goal; null shows no progress row. */
  progress: ObjectiveProgress | null
}

/** The smuggler's den, where the market sells the bulb cache and hands gear out. */
const MARKET_PLACE = 'ninefathom'
const MARKET_NAME = 'Ninefathom'
const MARKET: ObjectiveTargetHint = { kind: 'location', id: MARKET_PLACE }
const LEDGER: ObjectiveTargetHint = { kind: 'panel', key: 'tithe-ledger' }
const CREWS: ObjectiveTargetHint = { kind: 'panel', key: 'crew-panel' }

export const ACT_TWO_WHY = `Act 2 ends once one place has water ${ACT2_REGION_WATER} and your charisma ` +
  `is ${ACT2_CHARISMA}. Water comes back where a crew of ${TEAM_SIZE} or more plants with a bulb cache.`

const glass = (n: number): string => n.toFixed(0)
const PERCENT = 100
const SHORT_WHY = `Paying less than ${PARTIAL_PAYMENT_FRACTION * PERCENT}% of a tithe costs the Company's patience. `
const HARVEST_WHY = 'Saltglass for the tithes comes from crews cutting glass. A prospecting crew ' +
  'looks for new fields and only now and then brings back a small cache.'
const crewWords = (crew: PlantCrew): string => `the crew of ${crew.size} at ${crew.place}`
/** At the crew's place the Crews panel has its card; elsewhere, Show points at the place. */
const crewTarget = (crew: PlantCrew): ObjectiveTargetHint =>
  crew.here ? CREWS : { kind: 'location', id: crew.placeId }

/** The banner's wording, Show target and progress for one act 2 step. */
export function actTwoBanner(step: ActTwoStep): ActTwoBanner {
  switch (step.kind) {
    case 'harvest': {
      const field = fieldDisplayName(step.fieldId)
      return {
        title: `Set the crew at ${step.crew.place} to harvest`,
        substeps: [
          step.crew.here
            ? `In the Crews panel, press ${field} on the prospecting crew.`
            : `Go to ${step.crew.place}, then press ${field} on its crew card.`,
          `No crew works ${field}. Prospecting earns little saltglass.`,
        ],
        why: HARVEST_WHY,
        target: crewTarget(step.crew),
        progress: null,
      }
    }
    case 'short':
      return {
        title: 'Your crews will fall short of the next tithe',
        substeps: [
          `About ${glass(step.have)} of ${glass(step.due)} saltglass by day ${step.dueDay}.`,
          step.next ? `Still to do: ${actTwoBanner(step.next).title}.` : 'Keep your other crews harvesting, and pay what you can.',
        ],
        why: SHORT_WHY + ACT_TWO_WHY,
        target: LEDGER,
        progress: null,
      }
    case 'crew':
      return {
        title: `You need a crew of ${TEAM_SIZE} or more to plant`,
        substeps: [
          'Win another clan: each clan that pledges to you adds a crew.',
          'Smaller crews can still harvest saltglass.',
        ],
        why: ACT_TWO_WHY,
        target: null,
        progress: null,
      }
    case 'buy':
      return {
        title: `Buy a bulb cache at ${MARKET_NAME}`,
        substeps: [
          `Go to ${MARKET_NAME}, press Trade and buy a Bulb cache.`,
          `It costs ${step.price} saltglass. You have ${glass(step.glass)}.`,
        ],
        why: ACT_TWO_WHY,
        target: MARKET,
        progress: { current: Math.min(step.glass, step.price), target: step.price },
      }
    case 'give':
      return {
        title: `Give the bulb cache to a crew of ${TEAM_SIZE} or more`,
        substeps: [
          `In the market at ${MARKET_NAME}, choose a crew and press issue to crew.`,
          `A crew smaller than ${TEAM_SIZE} cannot plant, and gear cannot be taken back.`,
        ],
        why: ACT_TWO_WHY,
        target: MARKET,
        progress: null,
      }
    case 'plant':
      return {
        title: `Set the crew at ${step.crew.place} to plant`,
        substeps: [
          step.crew.here
            ? `In the Crews panel, press plant on ${crewWords(step.crew)}.`
            : `Go to ${step.crew.place}, then press plant on its crew card.`,
          'That crew carries the bulb cache. Planting earns no saltglass.',
        ],
        why: ACT_TWO_WHY,
        target: crewTarget(step.crew),
        progress: null,
      }
    case 'water':
      return {
        title: 'Keep planting until the water comes back',
        substeps: [
          `Water ${glass(step.water)} of ${ACT2_REGION_WATER}. Keep ${crewWords(step.crew)} planting.`,
          'Keep your other crews harvesting to pay the tithes.',
        ],
        why: ACT_TWO_WHY,
        target: crewTarget(step.crew),
        progress: { current: step.water, target: ACT2_REGION_WATER },
      }
    case 'charisma':
      return {
        title: 'Pay the next tithe in full',
        substeps: [
          `${glass(step.due)} saltglass due on day ${step.dueDay}. Paying it in full adds ${CHARISMA_PER_TITHE} charisma.`,
          `Charisma ${step.charisma} of ${ACT2_CHARISMA}.`,
        ],
        why: ACT_TWO_WHY,
        target: LEDGER,
        progress: { current: step.charisma, target: ACT2_CHARISMA },
      }
  }
}
