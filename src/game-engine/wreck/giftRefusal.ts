// src/game-engine/wreck/giftRefusal.ts
// PURE prose for the gift command's refusal codes — no world, no React.
//
// Mirrors wreck/pledgeRefusal.ts: commands/outcome.ts's contract keeps
// player-facing prose out of the command/rule functions themselves, so this
// is the one place a stable reason code becomes player-facing text.
// WreckVisitSystem.giftPlayerWreck already returns a CommandOutcome; this
// is the mapping CommandWiring.ts's onGift needs to stop discarding it
// (docs/PRD/game-completion/baseline/wp02-critic-verdict.md, finding 3b).

import type { GiftRefusal } from '../WreckVisitSystem'

export function giftRefusalMessage(reason: GiftRefusal): string {
  switch (reason) {
    case 'not-present':
      return 'You must stand among them to offer a gift.'
    case 'no-wreck':
      return 'There is no clan here to gift.'
    case 'gift-cap-reached':
      return 'They have accepted all they will take from you this visit.'
    case 'insufficient-glass':
      return 'You do not have enough saltglass to offer.'
  }
}
