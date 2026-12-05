// src/ui/BuiltEndCard.tsx
// Saltglass SEND: one centred card once the built game ends at the end of
// act 2 (game-engine/acts/builtEnd.ts). It says what the player achieved and
// that acts 3 and 4 are coming; Keep playing closes it for this campaign
// through the player:close_built_end command, so the UI never writes world.

import { useGameStore } from './store'
import { EventBus } from '../EventBus'
import { builtEndCardOpen } from '../game-engine/acts/builtEnd'
import { BUILT_END_BUTTON, BUILT_END_TITLE, builtEndLines, builtEndStats } from './builtEndCopy'
import CenterFrame, { CENTER_LAYER } from './CenterFrame'
import { palette, button } from './theme'

export default function BuiltEndCard() {
  // Not a selector on world: GameDriver re-emits the same mutable object.
  const { world } = useGameStore()
  if (world.ending !== null || !builtEndCardOpen(world.flags)) return null

  return (
    <CenterFrame zIndex={CENTER_LAYER.builtEnd} backdrop="scene">
      <div data-testid="built-end-card">
        <div style={styles.title}>{BUILT_END_TITLE}</div>
        {builtEndLines(builtEndStats(world)).map(line => (
          <p key={line} style={styles.line}>{line}</p>
        ))}
        <div style={styles.actions}>
          <button style={styles.primary} onClick={() => EventBus.emit('player:close_built_end', {})}>
            {BUILT_END_BUTTON}
          </button>
        </div>
      </div>
    </CenterFrame>
  )
}

const styles = {
  title: {
    color: palette.amberGlass,
    fontSize: 15,
    fontWeight: 600 as const,
    marginBottom: 6,
  },
  line: {
    color: palette.text,
    fontSize: 13,
    lineHeight: 1.5,
    margin: '0 0 4px',
  },
  actions: {
    display: 'flex',
    marginTop: 12,
    justifyContent: 'flex-end' as const,
  },
  primary: { ...button.base, ...button.active, fontSize: 12, padding: '7px 14px' },
}
