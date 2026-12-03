// src/ui/map2d/mapStyle.ts
// The 2D map's sand colour, marker size and place-label colours. Kept apart
// from drawMap.ts so the e2e specs can import them without the renderer. A label is dark ink
// with a sand halo: light text on light sand was hard to read (S118 play).

import { palette } from '../theme'

/** The salt-flat backdrop: bleached salt white. */
export const SALT_WHITE = '#ece6d8'
/** A place label's letters. */
export const LABEL_FILL = palette.ink
/** The halo round each letter, so a label also reads over a dark dune band. */
export const LABEL_HALO = SALT_WHITE

/** Marker radius in canvas pixels. */
export const MARKER_RADIUS_PX = 7
