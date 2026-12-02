import { clearIndexedDbPersistence, connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, terminate, type Firestore } from 'firebase/firestore'
import { app, useEmulators } from './firebaseAuth'

export { app, auth, useEmulators } from './firebaseAuth'

// Local Chrome against the emulator, first getDoc after sign-in:
// default WebChannel 65ms, auto-detect 16ms, forced long polling 11ms.
// VITE_FIRESTORE_TRANSPORT=default|auto|long-polling overrides the production choice.
function productionTransport() {
  const chosen = import.meta.env.VITE_FIRESTORE_TRANSPORT
  if (chosen === 'default' || chosen === 'auto' || chosen === 'long-polling') return chosen
  return 'long-polling'
}

function openFirestore(): Firestore {
  if (useEmulators || typeof indexedDB === 'undefined') {
    const next = initializeFirestore(app, { experimentalForceLongPolling: true })
    if (useEmulators) connectFirestoreEmulator(next, '127.0.0.1', 8080)
    return next
  }
  const cache = persistentLocalCache({ tabManager: persistentMultipleTabManager() })
  const transport = productionTransport()
  const settings = transport === 'default'
    ? { localCache: cache, experimentalAutoDetectLongPolling: false }
    : transport === 'auto'
      ? { localCache: cache, experimentalAutoDetectLongPolling: true }
      : { localCache: cache, experimentalForceLongPolling: true }
  return initializeFirestore(app, settings)
}

export let db = openFirestore()

export async function recycleFirestore() {
  const previous = db
  await terminate(previous)
  try {
    await clearIndexedDbPersistence(previous)
  } catch {
    // Another tab can hold the persistence lock. The reload below still drops this page.
  }
  if (typeof window !== 'undefined') {
    window.location.replace('/')
    return
  }
  db = openFirestore()
}
