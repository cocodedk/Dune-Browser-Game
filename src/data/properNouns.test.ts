// src/data/properNouns.test.ts
// S123: no Dune proper noun in text a player can see. Scans the exported
// dialogue trees, the character roster and the objective copy at runtime, so
// strings split across source lines are checked whole. Ids, flag keys and
// comments are out of scope and not scanned.
import { describe, it, expect } from 'vitest'
import { DIALOGUES } from './dialogues'
import {
  STORY_NODES, BRIEFING_NODES, LEDGER_NODES, REDWALL_TRUST_NODES,
  TABR_DILEMMA_NODES, Q1_DEBRIEF_NODES,
} from './dialogue'
import { INITIAL_CHARACTERS } from './characters'
import { actTwoBanner } from '../ui/actTwoObjectiveCopy'
import type { ActTwoStep } from '../ui/actTwoObjective'
import { LATER_ACT_PLACEHOLDER, OBJECTIVE_COPY, PANEL_LABELS, POST_OPENING_PLACEHOLDER, TRUST_MET_COPY } from '../ui/objectiveCopy'
import type { DialogueNode, GameEvent } from '../types'
import { EventBus } from '../EventBus'
import { runAgentCampaign } from '../game-engine/sim/agents/harness'
import { pathfinderAgent } from '../game-engine/sim/agents/pathfinder'
import { CAMPAIGN_THROUGH_DAY } from '../game-engine/sim/sweep/runOne'
import { rejectionMessage, type TravelRejection } from '../game-engine/travel/rules'
import { assaultRefusalMessage, type AssaultRefusal } from '../game-engine/acts/endgame'
import { assignRefusalMessage, type AssignRefusal } from '../game-engine/troops/assign'
import { purchaseRefusalMessage, type PurchaseRefusal, MARKET_STOCK } from '../game-engine/market/market'
import { findMessage, type FindKind } from '../game-engine/troops/prospect'
import { siteYield, type SiteKind } from '../game-engine/desert/sites'
import { settleRefusalMessage } from '../game-engine/tithe/settlementRefusal'
import { autoShipRefusalMessage } from '../game-engine/tithe/autoShipRefusal'
import { giftRefusalMessage } from '../game-engine/wreck/giftRefusal'
import { pledgeChainRefusalMessage } from '../game-engine/wreck/pledgeRefusal'
import { assignCrewRefusalMessage } from '../game-engine/troops/assignCrewRefusal'
import { issueRefusalMessage } from '../game-engine/troops/equipmentRefusal'
import type { SettleRefusal } from '../game-engine/commands/settleCommand'
import type { GiftRefusal } from '../game-engine/WreckVisitSystem'
import type { PledgeRefusal } from '../game-engine/WreckSystem'
import type { AssignCrewRefusal } from '../game-engine/commands/assignCrewCommand'
import type { IssueRefusal } from '../game-engine/troops/equipment'

/** S123's and S130's listed nouns; each is replaced by a world-bible name or a plain word. */
const DUNE_NOUNS = new RegExp('\\b(' + [
  'Thufir', 'Stilgar', 'Atreides', 'Fremen', 'Sardaukar', 'Duke', 'Emperor', 'Arrakis',
  'Harkonnens?', 'Imperial', 'Imperium', 'Empire', 'Kaitain', 'Giedi Prime', 'heighliners?',
  'Shai-Hulud', 'Usul', 'Baron', 'Guild',
].join('|') + ')\\b', 'i')

/** S49: old engine words the bible replaced (saltglass, wreck, tithe, skiff, the Grey). */
const OLD_TERMS = new RegExp('\\b(' + [
  'spice', 'sietch(es)?', 'tribute', 'loyalty', 'makers?', 'wormsign', 'worms?', 'blow', 'thopter',
  'ornithopter', 'Fedaykin', 'Krys', 'palace', 'dunes', 'sand', 'ecology', 'solaris?',
].join('|') + ')\\b', 'i')

/** S134: one word per thing in player text: trust, not loyalty; tithe, not tribute. */
const RETIRED_WORDS = /\b(tribute|loyalty)\b/i

/** Pathfinder seed 1 reaches act 2 (sim/agents/pathfinder.test.ts). */
const SIM_SEED = 1

const TREES: DialogueNode[][] = [
  ...Object.values(DIALOGUES), STORY_NODES, BRIEFING_NODES, LEDGER_NODES,
  REDWALL_TRUST_NODES, TABR_DILEMMA_NODES, Q1_DEBRIEF_NODES,
]

function dialogueStrings(): string[] {
  return TREES.flat().flatMap(node => [
    node.speaker, node.text, ...node.choices.map(choice => choice.text),
  ])
}

/** One act 2 step of each kind (SA7), so every banner line is scanned. */
const PLANT_CREW = { id: 'group_saint_ebba', placeId: 'saint_ebba', place: 'Saint Ebba', size: 40, here: false }
const ACT_TWO_STEPS: ActTwoStep[] = [
  { kind: 'short', have: 90, due: 152, dueDay: 60, next: { kind: 'give' } }, { kind: 'buy', glass: 16, price: 40 }, { kind: 'give' }, { kind: 'crew' },
  { kind: 'plant', crew: PLANT_CREW }, { kind: 'plant', crew: { ...PLANT_CREW, here: true } },
  { kind: 'water', water: 10, crew: PLANT_CREW }, { kind: 'charisma', charisma: 47, due: 45, dueDay: 36 },
]

function copyStrings(): string[] {
  const actTwo = ACT_TWO_STEPS.map(actTwoBanner).flatMap(o => [o.title, ...(o.substeps ?? []), o.why])
  const roster = INITIAL_CHARACTERS.flatMap(c => [c.name, c.role])
  const objectives = [...Object.values(OBJECTIVE_COPY), TRUST_MET_COPY].flatMap(o => [o.title, ...(o.substeps ?? []), o.why])
  return [...roster, ...objectives, ...actTwo, ...Object.values(PANEL_LABELS), POST_OPENING_PLACEHOLDER, LATER_ACT_PLACEHOLDER]
}

describe('proper nouns in visible text', () => {
  it('scans a non-trivial corpus', () => {
    expect(dialogueStrings().length).toBeGreaterThan(300)
    expect(copyStrings().length).toBeGreaterThan(40)
  })

  it('keeps every listed Dune noun out of dialogue', () => {
    expect(dialogueStrings().filter(s => DUNE_NOUNS.test(s))).toEqual([])
  })

  it('keeps every listed Dune noun out of roster and objective copy', () => {
    expect(copyStrings().filter(s => DUNE_NOUNS.test(s))).toEqual([])
  })

  it('says trust and tithe, never loyalty or tribute', () => {
    expect([...dialogueStrings(), ...copyStrings()].filter(s => RETIRED_WORDS.test(s))).toEqual([])
  })
})

const TRAVEL: TravelRejection[] = ['same-location', 'already-traveling', 'unknown-location', 'undiscovered', 'out-of-range', 'finish-the-conversation']
const ASSAULT: AssaultRefusal[] = ['already-destroyed', 'untrained', 'too-few', 'capital-locked']
const ASSIGN: AssignRefusal[] = ['too-small', 'no-target', 'target-undiscovered', 'target-exhausted', 'already-assigned', 'needs-skiff']
const PURCHASE: PurchaseRefusal[] = ['unknown-item', 'cannot-afford', 'tier-locked', 'not-at-market']
const FINDS: FindKind[] = ['field', 'skill', 'cache', 'wreck']
const SITES: SiteKind[] = ['glass_seam', 'hulk', 'outcrop', 'cache']
const SETTLE: SettleRefusal[] = ['no-pending-settlement', 'amount-negative', 'amount-exceeds-available']
const GIFT: GiftRefusal[] = ['not-present', 'no-wreck', 'gift-cap-reached', 'insufficient-glass']
const PLEDGE: PledgeRefusal[] = ['not-present', 'no-wreck', 'not-fremen', 'already-pledged', 'not-loyal-enough', 'charisma-cap']
const CREW: AssignCrewRefusal[] = ['unknown-crew', 'crew-destroyed', 'too-far']
const ISSUE: IssueRefusal[] = ['unknown-equipment', 'already-issued', 'no-target', 'unknown-crew', 'crew-destroyed']

function refusalStrings(): string[] {
  return [
    ...TRAVEL.map(rejectionMessage), ...ASSAULT.map(assaultRefusalMessage),
    ...ASSIGN.map(assignRefusalMessage), ...PURCHASE.map(purchaseRefusalMessage),
    ...FINDS.map(kind => findMessage({ kind, density: 1 })),
    ...SITES.map(kind => siteYield(kind).message),
    ...SETTLE.map(settleRefusalMessage), autoShipRefusalMessage('auto-ship-locked'),
    ...GIFT.map(giftRefusalMessage), ...PLEDGE.map(pledgeChainRefusalMessage),
    ...CREW.map(assignCrewRefusalMessage), ...ISSUE.map(issueRefusalMessage),
    ...MARKET_STOCK.flatMap(item => [item.label, item.description]),
  ]
}

/** Every event message a headless pathfinder campaign emits; world.events keeps only the last few. */
function simEventStrings(): string[] {
  const messages: string[] = []
  const collect = ({ event }: { event: GameEvent }) => { messages.push(event.message) }
  EventBus.on('event:fired', collect)
  try {
    runAgentCampaign(pathfinderAgent, SIM_SEED, 'normal', { throughDay: CAMPAIGN_THROUGH_DAY })
  } finally {
    EventBus.off('event:fired', collect)
  }
  return messages
}

describe('proper nouns and old terms in engine messages', () => {
  it('keeps them out of refusal, find and market text', () => {
    const strings = refusalStrings()
    expect(strings.length).toBeGreaterThan(45)
    expect(strings.filter(s => DUNE_NOUNS.test(s) || OLD_TERMS.test(s))).toEqual([])
  })

  it('keeps them out of every event a sim campaign emits', () => {
    const messages = simEventStrings()
    expect(messages.length).toBeGreaterThan(50)
    expect([...new Set(messages.filter(s => DUNE_NOUNS.test(s) || OLD_TERMS.test(s)))]).toEqual([])
  })
})
