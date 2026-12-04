// src/ui/WaitButton.tsx
// "Wait until something happens" (Saltglass S143), beside the speed buttons.
// The owner, short of glass between tithes: "what do I do meanwhile?" The
// clock runs at top speed until the next event or decision, then drops back
// to his own speed (runtime/waitRun.ts). Re-rendered by StatusBar on every
// world update, so the pressed state reads the live wait.

import { EventBus } from '../EventBus'
import { world } from '../game-engine/GameState'
import { clockHeld } from '../game-engine/pause'
import { isWaiting } from '../runtime/waitRun'
import { button } from './theme'
import { WAIT_HINT, WAIT_LABEL } from './waitCopy'

export default function WaitButton() {
  const waiting = isWaiting()
  return (
    <button
      onClick={() => EventBus.emit('game:wait', {})}
      disabled={waiting || clockHeld(world)}
      aria-pressed={waiting}
      title={WAIT_HINT}
      style={{ ...button.base, ...(waiting ? button.active : {}) }}
    >
      {WAIT_LABEL}
    </button>
  )
}
