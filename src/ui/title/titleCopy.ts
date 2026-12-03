// The game's name and the words around it, held once (docs/PRD/saltglass/04-decisions.md,
// "S50 title": "Saltglass" is a working title, kept in one constant so it is cheap to change).
// index.html cannot import this; its <title> repeats GAME_TITLE by hand.

export const GAME_TITLE = 'Saltglass'

// From the world bible: the Inner Sea dried up, and the wreck clans stayed in its ships.
export const GAME_TAGLINE = 'The Inner Sea is gone. The wreck clans remain.'

export const LOADING_TEXT = `Loading ${GAME_TITLE}…`
