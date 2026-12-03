// src/ui/TrustGain.tsx
// "+N trust" beside the trust bar when the shown place's trust rises
// (Saltglass S137). Clears itself after MESSAGE_CLEAR_MS, like a message.
// Gains only: a fall is already plain on the bar.

import { useEffect, useRef, useState } from 'react'
import { useGameStore } from './store'
import { trustGain, type TrustReading } from './moments'
import { MESSAGE_CLEAR_MS } from './toastPolicy'
import { palette } from './theme'

interface Props { placeId: string; value: number }

export default function TrustGain({ placeId, value }: Props) {
  // Not a `s => s.world` selector: world is mutated in place, so that never re-renders.
  const { world } = useGameStore()
  const last = useRef<TrustReading | null>(null)
  const [gain, setGain] = useState(0)

  useEffect(() => {
    const next = { world, placeId, value }
    const rose = trustGain(last.current, next)
    last.current = next
    // A fall or another place clears any gain still showing.
    setGain(rose)
    if (rose <= 0) return
    const timer = setTimeout(() => setGain(0), MESSAGE_CLEAR_MS)
    return () => clearTimeout(timer)
  }, [world, placeId, value])

  if (gain <= 0) return null
  return <span data-trust-gain="" style={styles.gain}>+{gain} trust</span>
}

const styles = {
  gain: { color: palette.amberGlass, fontSize: 12, fontWeight: 600 },
}
