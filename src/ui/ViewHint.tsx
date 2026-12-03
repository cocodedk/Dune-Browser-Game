// src/ui/ViewHint.tsx
// Tells the player what the controls do *here*.
//
// The hint used to be one fixed line describing the map, shown in every view
// including the ones where none of it applied. Standing in a location, it said
// "click a sietch to travel" over a scene with nothing clickable in it — which
// is worse than saying nothing, because it sends the player hunting for a
// control that does not exist.

import { useEffect, useState } from 'react'
import { EventBus } from '../EventBus'
import { useGameStore } from './store'
import { dialogueIsCloseable } from '../game-engine/DialogueSystem'
import type { SceneModeId } from '../types'
import { palette } from './theme'
import { hintFor } from './viewHintCopy'
import { is2DView } from './viewFlag'

/** Read once: the view is fixed for the page's life. */
const IS_2D = is2DView(window.location.search)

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

  const text = hintFor(mode, IS_2D, closeable)

  return <div style={styles.hint}>{text}</div>
}

/** Tight opaque halo plus a wide soft one — legible over sand or sky. */
const HALO = [
  '0 0 2px rgba(8,5,2,0.95)',
  '0 1px 3px rgba(8,5,2,0.9)',
  '0 2px 12px rgba(8,5,2,0.75)',
].join(', ')

const styles = {
  hint: {
    position: 'absolute' as const,
    bottom: 12,
    left: 20,
    color: palette.textDim,
    fontSize: 11,
    textShadow: HALO,
    pointerEvents: 'none' as const,
  },
}
