// src/ui/marketCopy.ts
// The words the market shows (Saltglass S133a).

/** The market's title: the place it is in, since nobody named runs it on screen. */
export function marketTitle(placeName: string): string {
  return `${placeName} market`
}

/** A buy button: the verb, then the price in saltglass. */
export function buyLabel(price: number): string {
  return `Buy (${price})`
}
