import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { app, auth, useEmulators } from './firebaseAuth'

export { app, auth, useEmulators }

// Production uses the default WebChannel transport plus a persistent multi-tab cache.
// Long polling is only for the local emulator, where the browser channel was closing.
export const db = useEmulators
  ? initializeFirestore(app, { experimentalForceLongPolling: true })
  : initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })

if (useEmulators) connectFirestoreEmulator(db, '127.0.0.1', 8080)
