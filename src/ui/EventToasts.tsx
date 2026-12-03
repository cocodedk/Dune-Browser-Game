// src/ui/EventToasts.tsx
// Messages, where the player is actually looking.
//
// Every message in this game went to EventLog, at the bottom of the right-hand
// command column. A player watching Arrakis in the centre of the screen never
// reads it, so a refused click ("Saint Ebba is out of range on foot") landed
// somewhere invisible and the game appeared to ignore the input entirely.
//
// This layer floats the same messages on the screen's centre line and lets
// them pass on their own. It does not replace EventLog — the log remains the
// scrollback for anything missed.

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { EventBus } from '../EventBus'
import { palette } from './theme'
import { CENTER_FRAME_MARGIN_PX, CENTER_FRAME_WIDTH_CSS, CENTER_LAYER, useOpenBoxBottom } from './CenterFrame'
import { BAND_CLEARANCE_PX, TOAST_TOP_CSS } from './centreBand'
import { toastDurationMs, MAX_VISIBLE, MESSAGE_CLEAR_MS } from './toastPolicy'
import { MOMENT_BANNER, watchMoments } from './moments'
import type { MomentKind } from '../audio/momentTones'
import type { GameEvent } from '../types'

interface Toast {
  id: string
  message: string
  /** Drives the fade-out, which starts before the toast is dropped. */
  leaving: boolean
  /** Set on a moment's banner (Saltglass S137), which draws brighter. */
  moment?: MomentKind
}

/** How long the fade takes. Subtracted from the visible time, not added to it. */
const FADE_MS = 320

export default function EventToasts() {
  const [toasts, setToasts] = useState<Toast[]>([])
  const boxBottom = useOpenBoxBottom()
  const layerRef = useRef<HTMLDivElement>(null)
  const [layerHeight, setLayerHeight] = useState(0)

  // The column's own height, so a tall box cannot push it off the screen.
  useLayoutEffect(() => {
    setLayerHeight(layerRef.current?.offsetHeight ?? 0)
  }, [toasts])

  useEffect(() => {
    // Timers are tracked so unmount cancels them; a setState after unmount is
    // both a React warning and a real leak when modes swap quickly.
    const timers = new Set<ReturnType<typeof setTimeout>>()

    const later = (fn: () => void, ms: number) => {
      const t = setTimeout(() => { timers.delete(t); fn() }, ms)
      timers.add(t)
    }

    const show = (toast: Toast, ms: number) => {
      setToasts(prev => [...prev, toast].slice(-MAX_VISIBLE))

      later(() => {
        setToasts(prev => prev.map(t => t.id === toast.id ? { ...t, leaving: true } : t))
      }, Math.max(0, ms - FADE_MS))

      later(() => setToasts(prev => prev.filter(t => t.id !== toast.id)), ms)
    }

    const onEvent = ({ event }: { event: GameEvent }) => {
      const ms = toastDurationMs(event.type)
      if (ms > 0) show({ id: event.id, message: event.message, leaving: false }, ms)
    }

    let momentCount = 0
    const unwatch = watchMoments(kind => {
      momentCount += 1
      show({ id: `moment-${momentCount}`, message: MOMENT_BANNER[kind], leaving: false, moment: kind }, MESSAGE_CLEAR_MS)
    })

    EventBus.on('event:fired', onEvent)
    return () => {
      unwatch()
      EventBus.off('event:fired', onEvent)
      for (const t of timers) clearTimeout(t)
    }
  }, [])

  if (toasts.length === 0) return null

  // Under the open box, but never past the screen's bottom: on a box too
  // tall for the column below it, the column rides up over the box's foot.
  const top = boxBottom === null
    ? TOAST_TOP_CSS
    : Math.min(boxBottom + BAND_CLEARANCE_PX, window.innerHeight - layerHeight - CENTER_FRAME_MARGIN_PX)

  return (
    <div ref={layerRef} style={{ ...styles.layer, top }} aria-live="polite">
      {toasts.map(t => (
        <div
          key={t.id}
          data-message=""
          data-moment={t.moment}
          style={{ ...styles.toast, ...(t.moment ? styles.moment : {}), opacity: t.leaving ? 0 : 1 }}
        >
          {t.message}
        </div>
      ))}
    </div>
  )
}

const styles = {
  /**
   * Centred on the VIEWPORT, on the same line as every CenterFrame box, and
   * no wider than one (Saltglass S140): a message left of the boxes read as
   * less important. Above every box's layer, so an open box never hides one.
   *
   * Placed in the upper third rather than dead centre: the craft, the globe and
   * the descent all happen mid-frame, and covering them to say "task assigned"
   * trades one invisibility for a worse one.
   *
   * `top` is no longer the literal 18vh it once was: ObjectiveBanner.tsx now
   * occupies the band above, and at Playwright's 720px-tall viewport 18vh
   * left only 58px for a ~104px banner. centreBand.ts owns that arithmetic
   * for both surfaces and centreBand.test.ts pins it.
   *
   * While a box is open the column starts just under the lowest one
   * instead (Saltglass S141): over its top edge it hid the speaker's name
   * and portrait.
   *
   * pointerEvents none is load-bearing. The map is this game's primary control
   * surface and a transparent div over the middle of it would eat clicks on
   * exactly the wrecks the message is usually about.
   */
  layer: {
    position: 'fixed' as const,
    left: 0,
    width: '100%',
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: 8,
    pointerEvents: 'none' as const,
    zIndex: CENTER_LAYER.message,
  },
  toast: {
    boxSizing: 'border-box' as const,
    maxWidth: CENTER_FRAME_WIDTH_CSS,
    padding: '10px 20px',
    borderRadius: 4,
    background: 'rgba(16, 11, 5, 0.82)',
    border: `1px solid ${palette.line}`,
    color: palette.text,
    fontSize: 15,
    lineHeight: 1.45,
    textAlign: 'center' as const,
    textShadow: '0 1px 3px rgba(0,0,0,0.9)',
    boxShadow: '0 6px 22px rgba(0,0,0,0.45)',
    transition: `opacity ${FADE_MS}ms ease-out`,
  },
  moment: {
    border: `1px solid ${palette.amberGlass}`,
    color: palette.amberGlass,
    fontSize: 18,
    fontWeight: 600,
  },
}
