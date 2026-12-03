// src/ui/opening/OpeningScene.tsx
// Saltglass S94: the short opening New Campaign plays before act 1. Salt
// flats and sky are a CSS gradient; wrecks at three depths drift on a
// ParallaxScene above it. Captions advance on a timer, Skip ends it early,
// and onDone runs exactly once either way.

import { useCallback, useEffect, useRef, useState } from 'react'
import ParallaxScene, { type ParallaxLayer } from '../parallax/ParallaxScene'
import { button, palette, space } from '../theme'
import { CAPTION_MS, OPENING_CAPTIONS, OPENING_SKIP_LABEL } from './openingCopy'

/** Module-level so ParallaxScene never restarts its drift on a re-render. */
const LAYERS: readonly ParallaxLayer[] = [
  { sprite: 'wreck', depth: 0.15, y: 0.5 },
  { sprite: 'wreck', depth: 0.5, y: 0.62 },
  { sprite: 'wreck', depth: 0.9, y: 0.82 },
]

/** Called with onDone once; a parent that wants a retry remounts the scene. */
export default function OpeningScene({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0)
  const done = useRef(false)
  // The latest onDone, so a parent re-render never restarts the caption timer.
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  const finish = useCallback(() => {
    if (done.current) return
    done.current = true
    onDoneRef.current()
  }, [])

  useEffect(() => {
    if (done.current) return
    const timer = setTimeout(() => {
      if (index + 1 < OPENING_CAPTIONS.length) setIndex(index + 1)
      else finish()
    }, CAPTION_MS)
    return () => clearTimeout(timer)
  }, [index, finish])

  return (
    <div style={styles.root}>
      <ParallaxScene layers={LAYERS} />
      <p style={styles.caption} aria-live="polite">{OPENING_CAPTIONS[index]}</p>
      <button style={{ ...button.base, ...styles.skip }} onClick={finish}>
        {OPENING_SKIP_LABEL}
      </button>
    </div>
  )
}

const styles = {
  root: {
    position: 'fixed' as const,
    inset: 0,
    zIndex: 400,
    // Teal dusk sky above bleached salt flats, the bible palette.
    background: `linear-gradient(${palette.tealDusk} 0%, ${palette.tealDusk} 50%, ${palette.saltWhite} 100%)`,
  },
  caption: {
    position: 'absolute' as const,
    top: '15%',
    left: 0,
    right: 0,
    margin: 0,
    padding: `0 ${space.lg}px`,
    textAlign: 'center' as const,
    color: palette.saltWhite,
    fontSize: 20,
    letterSpacing: '0.04em',
    // Stays readable if a wrapped caption reaches the salt-white ground.
    textShadow: `0 1px 3px ${palette.ink}`,
  },
  skip: {
    position: 'absolute' as const,
    right: space.lg,
    bottom: space.lg,
  },
}
