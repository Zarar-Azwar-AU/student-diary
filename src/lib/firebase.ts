import { clearIndexedDbPersistence, connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, terminate, type Firestore } from 'firebase/firestore'
import { app, useEmulators } from './firebaseAuth'

export { app, auth, useEmulators } from './firebaseAuth'

// Production keeps the default WebChannel for listeners. The first Today read goes
// out over REST (see prime.ts) so paint does not wait for that channel to open.
// Long polling stays emulator-only, where the browser channel was closing.
function openFirestore(): Firestore {
  const next = !useEmulators && typeof indexedDB !== 'undefined'
    ? initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
    : initializeFirestore(app, { experimentalForceLongPolling: true })
  if (useEmulators) connectFirestoreEmulator(next, '127.0.0.1', 8080)
  return next
}

export let db = openFirestore()

export async function recycleFirestore() {
  const previous = db
  await terminate(previous)
  try {
    await clearIndexedDbPersistence(previous)
  } catch {
    // The emulator has no IndexedDB cache, and another open tab can hold the lock.
  }
  try {
    db = openFirestore()
  } catch {
    if (typeof window !== 'undefined') window.location.replace('/')
  }
}
