import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { app, auth, useEmulators } from './firebaseAuth'

export { app, auth, useEmulators }

export const db = useEmulators
  ? initializeFirestore(app, { experimentalForceLongPolling: true })
  : initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })

if (useEmulators) connectFirestoreEmulator(db, '127.0.0.1', 8080)
