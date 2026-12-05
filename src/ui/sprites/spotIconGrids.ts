// src/ui/sprites/spotIconGrids.ts
// Pixel art for the scene spots Gift, Speak, Depart (S160) and Pledge (S160b): one 16 x 16
// grid each, one character per pixel. ICON_COLOURS says what each character
// paints; '.' paints nothing, so the hotspot disc shows through. Each icon is
// drawn round, so its painted pixels stay inside the hotspot ring.

import { palette } from '../theme'

/** Rows and columns in every spot icon grid. */
export const ICON_GRID_SIZE = 16

/** The colour each grid character paints; null leaves the pixel clear. */
export const ICON_COLOURS: Record<string, string | null> = {
  '.': null,
  k: palette.ink,
  w: palette.saltWhite,
  a: palette.amberGlass,
  r: palette.rustRed,
}

/** Gift: a clay bowl heaped with amber glass. */
export const GIFT_ICON: readonly string[] = [
  '................',
  '......kkkk......',
  '.....kwwaak.....',
  '....kwaaaaak....',
  '..kkkaaaaaakkk..',
  '.kwaakaaaakwaak.',
  '.kaaaakaakaaaak.',
  'kkkkkkkkkkkkkkkk',
  'kwwwwwwwwwwwwwwk',
  'krrrrrrrrrrrrrrk',
  '.krrrrrrrrrrrrk.',
  '..kkrrrrrrrrkk..',
  '....kkkkkkkk....',
  '.....krrrrk.....',
  '....kkkkkkkk....',
  '................',
]

/** Speak: a speech bubble with two lines of words, its tail down to the left. */
export const SPEAK_ICON: readonly string[] = [
  '................',
  '................',
  '...kkkkkkkkkk...',
  '..kwwwwwwwwwwk..',
  '.kwwwwwwwwwwwwk.',
  '.kwwkkkkkkkkwwk.',
  '.kwwwwwwwwwwwwk.',
  '.kwwkkkkkkwwwwk.',
  '.kwwwwwwwwwwwwk.',
  '..kwwwwwwwwwwk..',
  '...kkwwkkkkkk...',
  '....kwwk........',
  '....kwk.........',
  '....kk..........',
  '................',
  '................',
]

/** Depart: a clay doorway open on daylight over the salt flats. */
export const DEPART_ICON: readonly string[] = [
  '................',
  '.....kkkkkk.....',
  '...kkrrrrrrkk...',
  '..krrraaaarrrk..',
  '..krraaaaaarrk..',
  '..krraaaaaarrk..',
  '..krraaaaaarrk..',
  '..krraaaaaarrk..',
  '..krraaaaawrrk..',
  '..krraaawwwrrk..',
  '..krrawwwwwrrk..',
  '..krrwwwwwwrrk..',
  '..krrwwwwwwrrk..',
  '..kkkkkkkkkkkk..',
  '................',
  '................',
]

/** Pledge: a striped pennant planted in a heap of sand. */
export const PLEDGE_ICON: readonly string[] = [
  '................',
  '.....kkk........',
  '....kwawk.......',
  '....kaakkkkkkk..',
  '....kaakrrrrrkk.',
  '....kaakrrrrrrk.',
  '....kaakwwwwwk..',
  '....kaakwwwwk...',
  '....kaakrrrrrk..',
  '....kaakrrrrrrk.',
  '....kaakkkkkkkk.',
  '....kaak........',
  '...kwaawkkk.....',
  '..kwaaaaaaakk...',
  '...kaaaaaarrk...',
  '.....kkkkkk.....',
]
