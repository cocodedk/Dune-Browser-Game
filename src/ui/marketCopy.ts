// src/ui/marketCopy.ts
// The words the market shows (Saltglass S133a).

/** The market's title: the place it is in, since nobody named runs it on screen. */
export function marketTitle(placeName: string): string {
  return `${placeName} market`
}

/**
 * S144: what a buy leaves against the next tithe, or null when the glass left
 * still covers it. `days` is whole days, as the Tithe Ledger shows them.
 */
export function shortOfTitheLine(short: number, days: number): string | null {
  if (short <= 0) return null
  const when = days <= 0 ? 'today' : `in ${days} ${days === 1 ? 'day' : 'days'}`
  return `Buying this leaves you ${Math.ceil(short)} short of the tithe due ${when}.`
}

/** A buy button: the verb, then the price in saltglass. */
export function buyLabel(price: number): string {
  return `Buy (${price})`
}
