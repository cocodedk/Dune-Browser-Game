// src/ui/confirmOpen.ts
// How many confirm steps (ConfirmModal.tsx) are open right now, so a card
// in the middle of the screen can step aside while one is (Saltglass S146):
// only one box shows at a time. A count, not a flag, so two open confirms,
// or React mounting one twice in development, still add up right.

import { useSyncExternalStore } from 'react'

let openCount = 0
const listeners = new Set<() => void>()

function notify(): void {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** True while at least one confirm step is open. */
export function isConfirmOpen(): boolean {
  return openCount > 0
}

/** Count one confirm step as open; call the returned function when it closes. */
export function registerConfirm(): () => void {
  openCount += 1
  notify()
  return () => {
    openCount -= 1
    notify()
  }
}

/** React's view of isConfirmOpen, re-rendering when a confirm opens or closes. */
export function useConfirmOpen(): boolean {
  return useSyncExternalStore(subscribe, isConfirmOpen)
}
