// src/ui/ViewHint.tsx
// Tells the player what the controls do *here*.
//
// The hint used to be one fixed line describing the map, shown in every view
// including the ones where none of it applied. Standing in a location, it said
// "click a wreck to travel" over a scene with nothing clickable in it — which
// is worse than saying nothing, because it sends the player hunting for a
// control that does not exist.

import { useEffect, useState } from 'react'
import { EventBus } from '../EventBus'
import { useGameStore } from './store'
import { dialogueIsCloseable } from '../game-engine/DialogueSystem'
import type { SceneModeId } from '../types'
import { type, textPlate } from './theme'
import { hintFor } from './viewHintCopy'

export default function ViewHint() {
  const [mode, setMode] = useState<SceneModeId>('strategic')
  // A pure selector over the store's world (dialogueIsCloseable), not a
  // second read of the DialogueSystem singleton — ViewHint stays dumb, the
  // mandatory-beat rule stays owned by DialogueSystem.ts's one function.
  const closeable = useGameStore(s => dialogueIsCloseable(s.world))

  useEffect(() => {
    // The bus has no unsubscribe-on-subscribe return, so off() is explicit.
    const onMode = (e: { mode: SceneModeId }) => setMode(e.mode)
    EventBus.on('scene:mode', onMode)
    return () => EventBus.off('scene:mode', onMode)
  }, [])

  const text = hintFor(mode, closeable)

  return <div style={styles.hint} data-testid="view-hint">{text}</div>
}

// Saltglass S135: a dark plate, not a text halo, keeps the hint readable on sand.

const styles = {
  hint: {
    position: 'absolute' as const,
    bottom: 12,
    left: 20,
    ...type.readable,
    ...textPlate,
    pointerEvents: 'none' as const,
  },
}
