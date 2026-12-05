// src/ui/CenterFrame.tsx
// The one frame every text box the player reads sits in: the dialogue
// panel, the decision card, the tithe decision and the confirm step.
//
// Saltglass S132. The owner (2026-12-03): "the text boxes could all appear
// dead center on the screen. now they are too low or to the left and it
// gives me a sense of they are of different importance". So every box now
// shares one width, one padding, one border and one place: the middle of
// the VIEWPORT, not of the scene band left of the command column.
//
// The frame is centred by its own fixed position (left/top 50% and a
// -50% translate), not by the backdrop's flex layout, so a backdrop may
// stop short of the command column and the box still lands dead centre.
//
// PORTALLED to document.body, and that is load-bearing: App.tsx's command
// column sets `backdropFilter`, which makes it the containing block for any
// `position: fixed` descendant, and the frame's own transform does the same
// for anything nested in it. Escaping to the body makes "fixed" mean the
// viewport again.
//
// Saltglass S140: the pop-up messages (EventToasts.tsx) and the objective
// banner (ObjectiveBanner.tsx) share this frame's centre line and width, so
// nothing the player reads sits left of the boxes.
//
// Saltglass S141: every open frame publishes its bottom edge, and the
// messages stack just under the lowest one instead of over its top edge,
// where they hid a speaker's name and portrait.

import { useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { COMMAND_COLUMN_WIDTH, palette } from './theme'

/** The widest any centred box draws. */
export const CENTER_FRAME_MAX_WIDTH_PX = 560
/** Inner padding, the same on every box. */
export const CENTER_FRAME_PADDING_PX = 20
/** Space kept between a box and the screen's edges or the command column. */
export const CENTER_FRAME_MARGIN_PX = 16
/**
 * On a narrow screen the box shrinks so that, centred on the viewport, it
 * still stops short of the command column: half its width may reach no
 * further right than the column's left edge less the margin. Below a
 * window of about 1100px the floor wins and the box may touch the column.
 */
const NARROW_WIDTH_UNFLOORED = `calc(100vw - ${2 * (COMMAND_COLUMN_WIDTH + CENTER_FRAME_MARGIN_PX)}px)`
/** The narrowest a box gets, so a blocking box never collapses on a small window. */
export const CENTER_FRAME_MIN_WIDTH_PX = 360
const NARROW_WIDTH = `max(${CENTER_FRAME_MIN_WIDTH_PX}px, ${NARROW_WIDTH_UNFLOORED})`
/** The width every centred box draws; the banner and messages use it as their cap. */
export const CENTER_FRAME_WIDTH_CSS = `min(${CENTER_FRAME_MAX_WIDTH_PX}px, ${NARROW_WIDTH})`

/** Stacking order: a later step always covers an earlier one. */
export const CENTER_LAYER = {
  /** The decision card: an open conversation covers it. */
  prompt: 90,
  /** The market: an open conversation covers it. */
  market: 95,
  dialogue: 100,
  /** The end of the built game: an open conversation finishes first; a tithe covers it. */
  builtEnd: 120,
  /** The tithe decision: one decision at a time. */
  settlement: 150,
  /** A confirm step is never itself interrupted. */
  confirm: 200,
  /** Messages: an open box never hides them. They take no clicks. */
  message: 210,
  /** The end of a run covers everything, messages included. */
  ending: 220,
} as const

/** The dim laid over what sits behind an open box. */
const BACKDROP = 'rgba(6,4,2,0.62)'

/**
 * What lies behind the box.
 * - none: nothing; the scene stays visible and clickable around the box.
 * - scene: dims and blocks the scene, leaving the command column readable.
 * - screen: dims and blocks everything.
 */
export type CenterBackdrop = 'none' | 'scene' | 'screen'

interface Props {
  zIndex: number
  backdrop: CenterBackdrop
  children: ReactNode
}

/** The bottom edge, in px from the viewport top, of every open frame. */
const openBottoms = new Map<object, number>()
const listeners = new Set<() => void>()

function publish(key: object, bottom: number | null): void {
  if (bottom === null) openBottoms.delete(key)
  else openBottoms.set(key, bottom)
  for (const l of listeners) l()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** The lowest bottom edge of any open frame, or null with none open. */
function lowestBottom(): number | null {
  return openBottoms.size === 0 ? null : Math.max(...openBottoms.values())
}

/** The lowest open box's bottom edge in px, or null while no box is open. */
export function useOpenBoxBottom(): number | null {
  return useSyncExternalStore(subscribe, lowestBottom, () => null)
}

export default function CenterFrame({ zIndex, backdrop, children }: Props) {
  const frameRef = useRef<HTMLDivElement>(null)

  // Re-measured when the box changes size (its text grows) and when the
  // window does (the box is centred on it, so its bottom moves).
  useLayoutEffect(() => {
    const el = frameRef.current
    if (!el) return
    const key = {}
    const measure = () => publish(key, el.getBoundingClientRect().bottom)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      publish(key, null)
    }
  }, [])

  return createPortal(
    <>
      {backdrop !== 'none' && (
        <div style={{ ...styles.backdrop, ...(backdrop === 'scene' ? styles.sceneOnly : {}), zIndex }} />
      )}
      <div ref={frameRef} style={{ ...styles.frame, zIndex }} data-center-frame="">
        {children}
      </div>
    </>,
    document.body,
  )
}

const styles = {
  backdrop: {
    position: 'fixed' as const,
    inset: 0,
    background: BACKDROP,
  },
  sceneOnly: { right: COMMAND_COLUMN_WIDTH },
  frame: {
    position: 'fixed' as const,
    left: '50%',
    top: '50%',
    transform: 'translate(-50%, -50%)',
    boxSizing: 'border-box' as const,
    width: CENTER_FRAME_WIDTH_CSS,
    maxHeight: `calc(100vh - ${CENTER_FRAME_MARGIN_PX * 2}px)`,
    overflowY: 'auto' as const,
    padding: CENTER_FRAME_PADDING_PX,
    background: 'rgba(16, 11, 5, 0.96)',
    border: `1px solid ${palette.amberGlass}`,
    borderRadius: 6,
    boxShadow: `0 10px 34px rgba(0,0,0,0.55), 0 0 40px ${palette.amberGlass}33`,
  },
}
