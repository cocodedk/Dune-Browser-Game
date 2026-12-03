// src/game-engine/troops/fieldDisplayName.ts
// Human name for a glass field id — GlassField (troops/types.ts) has no
// name slot, only an id authored by convention ('field_<place>_<qualifier>',
// data/glassFields.ts). Blind-play finding C5: those raw ids were leaking
// into player-facing text (crew buttons, order confirmations, the
// assignment event log) alongside otherwise-authored prose. Pure string
// formatting, not a data addition, so every caller stays a one-line swap.

/** Id tokens whose place name carries an apostrophe the id cannot hold
 * ("The Tern's Keel", data/villages.ts). */
const TOKEN_DISPLAY: Readonly<Record<string, string>> = { terns: "Tern's" }

/** 'field_terns_keel_pan' -> "Tern's Keel Pan". Drops the leading 'field' token
 * and title-cases the rest; any id with no leading 'field_' still formats
 * sensibly (title-cased, underscores to spaces). */
export function fieldDisplayName(fieldId: string): string {
  return fieldId
    .split('_')
    .filter((token, i) => !(i === 0 && token === 'field'))
    .map(token => TOKEN_DISPLAY[token] ?? (token.length === 0 ? token : token[0].toUpperCase() + token.slice(1)))
    .join(' ')
}
