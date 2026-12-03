import type { DialogueNode } from '../types';

export const smugglerOutpost: DialogueNode[] = [
  {
    id: 'smug_greet',
    speaker: 'Runner Chief',
    text: 'Well, well. Fresh dust on your boots and a strange look in your eyes. I deal in saltglass, off-worlder -- not sentiment. What do you want?',
    choices: [
      {
        id: 'smug_trade_offer',
        text: 'I want to trade. I have resources, you have routes. Let us make a deal.',
        nextId: 'smug_deal',
        effect: { influenceDelta: 5 },
      },
      {
        id: 'smug_demand_cut',
        text: 'I need your saltglass routes. Name your price, or I take them.',
        nextId: 'smug_threaten',
        effect: { loyaltyDelta: -10 },
      },
      {
        id: 'smug_ask_info',
        text: 'What can you tell me about the saltglass trade around here?',
        nextId: 'smug_info',
      },
    ],
  },
  {
    id: 'smug_deal',
    speaker: 'Runner Chief',
    text: 'A deal. Now that is a word I like. I move saltglass where the Malvanes cannot reach. My terms: I keep seventy percent. You get reliability.',
    choices: [
      {
        id: 'smug_accept_terms',
        text: 'Done. A smaller share of a reliable trade beats nothing.',
        nextId: 'smug_settled',
        effect: { glassDelta: 15, loyaltyDelta: 5, influenceDelta: 5 },
      },
      {
        id: 'smug_negotiate',
        text: 'Seventy is steep. How about fifty-fifty, and I guarantee no Company entanglements?',
        nextId: 'smug_negotiated',
        effect: { glassDelta: 5, influenceDelta: 3 },
      },
    ],
  },
  {
    id: 'smug_negotiated',
    speaker: 'Runner Chief',
    text: 'Fifty-fifty? Bold. But you have nerve, and nerve counts out here. All right -- we split evenly. Betray me and the desert buries you.',
    choices: [
      {
        id: 'smug_shake_on_it',
        text: 'Agreed. Profit to us both.',
        nextId: null,
        effect: { glassDelta: 20, influenceDelta: 8 },
      },
    ],
  },
  {
    id: 'smug_threaten',
    speaker: 'Runner Chief',
    text: 'Threats? In my own outpost? The Malvanes pay well for people like you -- as examples. Last chance: trade or leave.',
    choices: [
      {
        id: 'smug_back_trade',
        text: 'Fine. Let us trade. No need for bloodshed.',
        nextId: 'smug_deal',
        effect: { loyaltyDelta: 3 },
      },
      {
        id: 'smug_leave_tense',
        text: 'I will go. But I will remember this.',
        nextId: null,
        effect: { loyaltyDelta: -5, influenceDelta: -5 },
      },
    ],
  },
  {
    id: 'smug_info',
    speaker: 'Runner Chief',
    text: 'Information costs saltglass, off-worlder. The Company ships it, the Malvanes hoard it, and I move it past them both. There is opportunity for anyone smart enough to see it.',
    choices: [
      {
        id: 'smug_buy_in',
        text: 'I am smart enough. Let us do business.',
        nextId: 'smug_deal',
        effect: { glassDelta: -5, influenceDelta: 3 },
      },
      {
        id: 'smug_pass',
        text: 'I have heard enough. Goodbye.',
        nextId: null,
      },
    ],
  },
  {
    id: 'smug_settled',
    speaker: 'Runner Chief',
    text: 'Pleasure doing business. Saltglass flows, credits follow, and the desert stays silent about our arrangement.',
    choices: [
      {
        id: 'smug_depart',
        text: 'Until next time.',
        nextId: null,
        effect: { glassDelta: 10 },
      },
    ],
  },
];