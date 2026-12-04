// src/ui/ObjectiveBanner.styles.ts
// ObjectiveBanner.tsx's styles, split out to keep that file under the limit.

import { palette, type as typo } from './theme'
import { CENTER_FRAME_WIDTH_CSS } from './CenterFrame'
import { BANNER_TOP_CSS, BANNER_MAX_HEIGHT_PX } from './centreBand'

/** Tight opaque halo plus a wide soft one — legible over sand or sky. */
const HALO = [
  '0 0 2px rgba(8,5,2,0.95)',
  '0 1px 3px rgba(8,5,2,0.9)',
  '0 2px 12px rgba(8,5,2,0.75)',
].join(', ')

/** palette.panel at 90% — dark enough under textDim even over white. */
const BACKING = `${palette.panel}e6`
const BACKING_PAD_X_PX = 12
const BACKING_RADIUS_PX = 4

export const styles = {
  layer: {
    position: 'fixed' as const,
    top: BANNER_TOP_CSS,
    left: 0,
    width: '100%',
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    // The map is this game's primary control surface; a transparent strip
    // across it must not eat clicks. Only the two links opt back in.
    pointerEvents: 'none' as const,
    zIndex: 40,
  },
  block: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: 3,
    boxSizing: 'border-box' as const,
    maxWidth: CENTER_FRAME_WIDTH_CSS,
    // The budget centreBand.ts hands EventToasts its top from — capped so a
    // long authored title (WP05's Act 2-4 objectives) cannot grow down into
    // the message band on a 720px-tall viewport.
    maxHeight: BANNER_MAX_HEIGHT_PX,
    overflow: 'hidden' as const,
    textAlign: 'center' as const,
    // Saltglass S128: a dark backing, so the text keeps 4.5:1 contrast even
    // over the light sand of the 2D map. Side padding only: centreBand's
    // height budget has no room for more.
    background: BACKING,
    padding: `0 ${BACKING_PAD_X_PX}px`,
    borderRadius: BACKING_RADIUS_PX,
  },
  title: { color: palette.amberGlass, fontSize: 16, fontWeight: 600 as const, lineHeight: 1.25, textShadow: HALO },
  substep: { color: palette.textDim, fontSize: 12, lineHeight: 1.3, textShadow: HALO },
  progress: {
    color: palette.text, fontSize: 12,
    fontVariantNumeric: 'tabular-nums' as const, textShadow: HALO,
  },
  actions: { display: 'flex', gap: 12, marginTop: 1 },
  link: {
    pointerEvents: 'auto' as const,
    background: 'transparent',
    border: 'none',
    color: palette.textDim,
    fontSize: 11,
    letterSpacing: '0.04em',
    textDecoration: 'underline',
    cursor: 'pointer',
    padding: 0,
    textShadow: HALO,
  },
  // textDim, not the note's textFaint: textFaint falls under 4.5:1 on BACKING.
  why: { ...typo.note, color: palette.textDim, fontSize: 12, margin: 0, maxWidth: 560, textShadow: HALO },
}
