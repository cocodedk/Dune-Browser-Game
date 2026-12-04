// src/ui/actOneObjectiveCopy.ts
// Saltglass S143: the words the objective banner shows for each Act 1 step
// (actOneObjective.ts chooses the step). Title plus at most two lines, the
// budget centreBand.ts gives the banner, each short enough for one line.

import type { ActOneStep, ClanToWin, FindState } from './actOneObjective'
import type { ObjectiveTargetHint } from '../game-engine/acts/openingObjectives'
import { ACT1_PLEDGES, ACT1_FULL_TITHES } from '../game-engine/acts/transitions'
import type { ObjectiveCopy } from './objectiveCopy'
import { WAIT_LABEL } from './waitCopy'
import { CHARISMA_PER_CLAN, CHARISMA_PER_TITHE } from '../game-engine/wreck/loyalty'

export interface ActOneBanner extends ObjectiveCopy {
  /** What the Show button points at; null shows no Show button. */
  target: ObjectiveTargetHint | null
}

const ACT_GOAL_WHY = `Act 1 ends once ${ACT1_FULL_TITHES} tithes are paid in full and ` +
  `${ACT1_PLEDGES} clans have pledged to you.`

const glass = (n: number): string => n.toFixed(0)

function winLine(clan: ClanToWin): string {
  return clan.trusts
    ? `${clan.name} trusts you now: go there and press Pledge the clan.`
    : `Go to ${clan.name}: talk, gift saltglass, then pledge the clan.`
}

function findLine({ skiff, prospecting }: FindState): string {
  if (prospecting) return `Press ${WAIT_LABEL} to see what your crew finds.`
  if (skiff === 'issued') return 'Send the crew that has your skiff to prospect.'
  if (skiff === 'unissued') return 'Give your skiff to a crew, then send that crew to prospect.'
  return 'Buy a skiff at the market for a crew, then send it to prospect.'
}

const pledgedLine = (n: number): string => `Clans pledged to you: ${n} of ${ACT1_PLEDGES}`
const clanTarget = (clan: ClanToWin): ObjectiveTargetHint => ({ kind: 'location', id: clan.id })
const LEDGER: ObjectiveTargetHint = { kind: 'panel', key: 'tithe-ledger' }
/** The clan the player is working toward, by how many are pledged already. */
const NEXT_CLAN = ['a first', 'a second', 'a third']
const nextClan = (pledged: number): string => NEXT_CLAN[pledged] ?? 'another'

/** The banner's wording and Show target for one Act 1 step. */
export function actOneBanner(step: ActOneStep): ActOneBanner {
  switch (step.kind) {
    case 'short':
      return {
        title: 'Your crews will fall short of the next tithe',
        substeps: [
          `About ${glass(step.have)} of ${glass(step.due)} saltglass by day ${step.dueDay}. ` +
            (step.clan ? 'Win another clan.' : 'Find another clan.'),
          step.clan ? winLine(step.clan) : findLine(step.find),
        ],
        why: 'One crew cannot carry the tithes alone. Each clan that pledges to you ' +
          'adds a crew, and more crews bring in more saltglass.',
        target: step.clan ? clanTarget(step.clan) : LEDGER,
      }
    case 'tithe':
      return {
        title: 'Pay the next tithe in full',
        substeps: [
          `${glass(step.due)} saltglass due on day ${step.dueDay}. Your crews are on track.`,
          `Tithes paid in full: ${step.paid} of ${ACT1_FULL_TITHES}`,
        ],
        why: ACT_GOAL_WHY,
        target: LEDGER,
      }
    case 'pledge':
      return {
        title: `Win over the clan of ${step.clan.name}`,
        substeps: [winLine(step.clan), pledgedLine(step.pledged)],
        why: ACT_GOAL_WHY,
        target: clanTarget(step.clan),
      }
    case 'find':
      return {
        title: 'Find a hidden clan',
        substeps: [findLine(step.find), pledgedLine(step.pledged)],
        why: 'No clan you know can still be won. More clans live out in the desert, ' +
          'and only a crew out prospecting can find them.',
        target: null,
      }
    case 'capped':
      return {
        // One tithe in full closes the gap in real play (28 -> 33); the plural
        // keeps the title true if charisma ever fell further behind.
        title: `Pay ${step.need - step.charisma <= CHARISMA_PER_TITHE ? 'the next tithe' : 'the tithes'} ` +
          `in full to win ${nextClan(step.pledged)} clan`,
        substeps: [
          `${glass(step.due)} saltglass due on day ${step.dueDay}. Paying it in full adds ${CHARISMA_PER_TITHE} charisma.`,
          `Charisma ${step.charisma} of ${step.need}: at ${step.need}, ${nextClan(step.pledged)} clan can pledge.`,
        ],
        why: `A clan pledges only to a name it has heard of. Every ${CHARISMA_PER_CLAN} charisma ` +
          'lets you hold one more clan.',
        target: LEDGER,
      }
  }
}
