// src/ui/theme.ts
// Shared visual language for the UI layer.
//
// The panels sit beside a 3D desert with a deliberate palette, and previously
// read as plain dark boxes bolted on next to it. Centralising the tokens means
// the chrome can be tuned as one system rather than per-component, and that
// the UI shares the renderer's colour story instead of fighting it.

export const palette = {
  // The Saltglass bible palette. Amber glass is for accents, glows and
  // headings only — never body text on salt white (contrast 1.7).
  saltWhite: '#EDE6D6',
  rustRed: '#9A3F28',
  tealDusk: '#1F4E55',
  amberGlass: '#E8A53A',

  // Panel substrate — deep, warm, never neutral grey.
  ink: '#0d0906',
  panel: '#150f09',
  panelRaised: '#1d150c',
  line: '#3d2b10',
  lineSoft: '#241a0c',

  // Type.
  text: '#e0cfa8',
  textDim: '#a3916d',
  textFaint: '#7d6c4d',

  // Status accents.
  danger: '#c0392b',
  good: '#5a9e52',
} as const

/** The smallest body text a player is asked to read, in pixels. */
export const MIN_BODY_TEXT_PX = 13

export const type = {
  // A single display treatment for every panel heading.
  heading: {
    color: palette.amberGlass,
    fontSize: 11,
    fontWeight: 700 as const,
    letterSpacing: '0.18em',
    textTransform: 'uppercase' as const,
  },
  label: {
    color: palette.textDim,
    fontSize: 11,
  },
  value: {
    color: palette.text,
    fontSize: 12,
    fontVariantNumeric: 'tabular-nums' as const,
  },
  // Numbers that must be scannable at a glance sit larger and lighter.
  figure: {
    color: palette.text,
    fontSize: 15,
    fontWeight: 600 as const,
    fontVariantNumeric: 'tabular-nums' as const,
  },
  note: {
    color: palette.textFaint,
    fontSize: 10,
    fontStyle: 'italic' as const,
  },
  // Text the player must read to act (S135): upright, full body size, and
  // textDim, which clears 4.5:1 on every panel (textFaint does not).
  readable: {
    color: palette.textDim,
    fontSize: MIN_BODY_TEXT_PX,
    fontStyle: 'normal' as const,
  },
} as const

export const space = { xs: 3, sm: 6, md: 10, lg: 16 } as const

/**
 * A dark plate under text that sits straight on the map's light sand, so the
 * text keeps its contrast whatever is drawn beneath it.
 */
export const textPlate = {
  background: `${palette.panel}e6`,
  padding: `${space.xs}px ${space.sm}px`,
  borderRadius: space.xs,
} as const

/**
 * Width of the floating command column, in pixels.
 *
 * Shared with the renderer, which shifts the camera's optical centre by half
 * of it. The canvas runs full-bleed underneath the panels, so without that
 * shift Arrakis sits centred on the *canvas* and therefore visibly off-centre
 * in the part of the screen you can actually see.
 */
export const COMMAND_COLUMN_WIDTH = 340

/**
 * Standard panel shell. The hairline top edge reads as a carved seam rather
 * than a border, which keeps a stack of panels looking like one instrument
 * panel instead of a pile of boxes.
 */
export const panelShell = {
  padding: `${space.md}px ${space.md + 2}px`,
  background: palette.panel,
  borderTop: `1px solid ${palette.lineSoft}`,
  boxShadow: `inset 0 1px 0 rgba(255, 220, 160, 0.04)`,
} as const

export const button = {
  base: {
    background: palette.panelRaised,
    color: palette.textDim,
    border: `1px solid ${palette.line}`,
    borderRadius: 2,
    fontSize: 10,
    letterSpacing: '0.04em',
    padding: '4px 8px',
    cursor: 'pointer',
    transition: 'background 120ms, color 120ms, border-color 120ms',
  },
  active: {
    background: palette.amberGlass,
    color: palette.ink,
    borderColor: palette.amberGlass,
    fontWeight: 700 as const,
  },
  disabled: {
    opacity: 0.3,
    cursor: 'not-allowed',
    borderColor: palette.lineSoft,
  },
} as const

/** Horizontal rule used inside panels to separate repeated rows. */
export const divider = {
  borderBottom: `1px solid ${palette.lineSoft}`,
} as const

/** A labelled figure row — the workhorse layout of every readout panel. */
export const row = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  padding: '2px 0',
} as const
