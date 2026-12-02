import { initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword, signOut, type Auth } from 'firebase/auth'
import { connectFirestoreEmulator, doc, getDoc, getFirestore, setDoc, updateDoc } from 'firebase/firestore'
import { firebaseConfig } from '../src/lib/firebaseConfig'
import { DEMO_PASSWORD, PERSONAS, type UserProfile } from '../src/lib/types'
import { STAFF_ACCOUNTS, type PersonaUids } from '../src/seed/bundle'
import { resetDemoData } from '../src/seed/reset'

const useEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST)
const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)

if (useEmulator) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}

function adminProfile(email: string): UserProfile {
  return {
    email,
    displayName: 'Imran Qureshi',
    role: 'admin',
    initials: 'IQ',
    color: 'hsl(210 62% 42%)',
    schoolId: 'oakridge',
    active: true,
    classIds: [],
    childIds: [],
    childClassIds: [],
    studentId: null,
    phone: null,
  }
}

async function authFor(name: string): Promise<Auth> {
  const side: FirebaseApp = initializeApp(firebaseConfig, name)
  const sideAuth = getAuth(side)
  if (useEmulator) connectAuthEmulator(sideAuth, 'http://127.0.0.1:9099', { disableWarnings: true })
  return sideAuth
}

async function ensureLogin(email: string, password: string, label: string): Promise<string> {
  const sideAuth = await authFor(`seed-${label}`)
  try {
    const existing = await signInWithEmailAndPassword(sideAuth, email, password)
    const uid = existing.user.uid
    await signOut(sideAuth)
    return uid
  } catch (error) {
    const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
    if (code !== 'auth/invalid-credential' && code !== 'auth/user-not-found' && code !== 'auth/invalid-login-credentials') throw error
    const created = await createUserWithEmailAndPassword(sideAuth, email, password)
    const uid = created.user.uid
    await signOut(sideAuth)
    return uid
  }
}

const keys = ['parveen', 'imran', 'tahira', 'saad', 'ayesha'] as const
const uids = {} as PersonaUids
for (const key of keys) {
  const persona = PERSONAS.find((item) => item.displayName.split(' ')[0].toLowerCase() === key)
  if (!persona) throw new Error(`Missing persona ${key}`)
  uids[key] = await ensureLogin(persona.email, persona.password, key)
  console.log(`${persona.displayName}: ${uids[key]}`)
}
for (const staff of STAFF_ACCOUNTS) {
  uids[staff.key] = await ensureLogin(staff.email, DEMO_PASSWORD, staff.key)
  console.log(`${staff.displayName}: ${uids[staff.key]}`)
}

await signInWithEmailAndPassword(auth, PERSONAS[1].email, DEMO_PASSWORD)
const adminUid = auth.currentUser?.uid
if (!adminUid || adminUid !== uids.imran) throw new Error('Admin sign-in did not match the seeded account.')

const bootstrapRef = doc(db, 'meta', 'bootstrap')
let bootstrap: Awaited<ReturnType<typeof getDoc>> | null = null
try {
  bootstrap = await getDoc(bootstrapRef)
} catch (error) {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
  if (code !== 'permission-denied') throw error
}
const profileRef = doc(db, 'users', adminUid)
const profile = await getDoc(profileRef)
const bootstrapData = bootstrap?.exists() ? bootstrap.data() as { done?: boolean } : undefined
if (bootstrapData?.done === true && !profile.exists()) {
  throw new Error('Firestore bootstrap is already closed, and this admin has no profile. Start from an empty database, or sign in as the admin who owns the diary and use Reset demo data.')
}
if (!bootstrap?.exists()) {
  await setDoc(bootstrapRef, { ownerUid: adminUid, done: false })
}
if (!profile.exists()) {
  await setDoc(profileRef, adminProfile(PERSONAS[1].email))
}

let count = 0
try {
  count = await resetDemoData(db, adminUid, uids)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
const latest = await getDoc(bootstrapRef)
if (latest.exists() && latest.data().done !== true) {
  await updateDoc(bootstrapRef, { done: true })
}

console.log(`Seeded ${count} Firestore documents for ${firebaseConfig.projectId}${useEmulator ? ' (emulator)' : ''}.`)
console.log(`Sign in with any demo email and password ${DEMO_PASSWORD}.`)
console.log('Email/Password auth must be enabled. No service account is required.')
process.exit(0)
