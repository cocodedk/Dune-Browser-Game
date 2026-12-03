// src/game-engine/saveStore.ts
// The IndexedDB transport for the one rolling Saltglass save. Envelope
// building and reading stay in persistence.ts; this file only moves bytes.
// Old Dune saves live in a different database and are never read (S33).

/** The Saltglass save database. A new name, so no Dune-era save is ever read. */
export const SAVE_DB_NAME = 'saltglass'
export const SAVE_STORE_NAME = 'world-state'
export const SAVE_KEY = 'current'
const SAVE_DB_VERSION = 1

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(SAVE_DB_NAME, SAVE_DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (db.objectStoreNames.contains(SAVE_STORE_NAME)) {
        db.deleteObjectStore(SAVE_STORE_NAME)
      }
      db.createObjectStore(SAVE_STORE_NAME)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

/** Run one request against the save store and close the database after. */
async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest,
  pick: (req: IDBRequest) => T,
): Promise<T> {
  const db = await openDB()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(SAVE_STORE_NAME, mode)
    const req = run(tx.objectStore(SAVE_STORE_NAME))
    tx.oncomplete = () => { db.close(); resolve(pick(req)) }
    tx.onerror = () => { db.close(); reject(tx.error) }
  })
}

export function writeRaw(envelope: unknown): Promise<void> {
  return withStore('readwrite', s => s.put(envelope, SAVE_KEY), () => undefined)
}

/** The raw stored value; `undefined` means no save exists. */
export function readRaw(): Promise<unknown> {
  return withStore('readonly', s => s.get(SAVE_KEY), req => req.result as unknown)
}

export function deleteRaw(): Promise<void> {
  return withStore('readwrite', s => s.delete(SAVE_KEY), () => undefined)
}
