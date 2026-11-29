import { deleteApp, getApp, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDocs, getFirestore, initializeFirestore, query, where, writeBatch, type DocumentReference, type Firestore } from 'firebase/firestore'
import { buildBundle, DEFAULT_UIDS, STAFF_ACCOUNTS, type PersonaUids } from './bundle'
import { bundleWrites, type WriteOp } from './writes'
import { DEMO_PASSWORD, PERSONAS } from '../lib/types'

function useEmulator() {
  const fromProcess = typeof process !== 'undefined' && Boolean(process.env?.FIRESTORE_EMULATOR_HOST || process.env?.FIREBASE_AUTH_EMULATOR_HOST)
  const fromVite = typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_EMULATORS === 'true'
  return fromProcess || fromVite
}

async function commitChunks(database: Firestore, ops: { ref: DocumentReference; data?: Record<string, unknown>; kind: 'set' | 'delete' }[]) {
  for (let index = 0; index < ops.length; index += 40) {
    const batch = writeBatch(database)
    for (const op of ops.slice(index, index + 40)) {
      if (op.kind === 'delete') batch.delete(op.ref)
      else batch.set(op.ref, op.data ?? {})
    }
    await batch.commit()
  }
}

function sideApp(label: string) {
  return initializeApp(getApp().options, `reset-${label}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`)
}

async function accountUid(label: string, email: string) {
  const app = sideApp(label)
  const auth = getAuth(app)
  if (useEmulator()) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const cred = await signInWithEmailAndPassword(auth, email, DEMO_PASSWORD)
  const uid = cred.user.uid
  await deleteApp(app)
  return uid
}

async function asAccount<T>(label: string, email: string, run: (database: Firestore) => Promise<T>) {
  const app = sideApp(label)
  const auth = getAuth(app)
  const database = useEmulator() && typeof window !== 'undefined'
    ? initializeFirestore(app, { experimentalForceLongPolling: true })
    : getFirestore(app)
  if (useEmulator()) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(database, '127.0.0.1', 8080)
  }
  await signInWithEmailAndPassword(auth, email, DEMO_PASSWORD)
  try {
    return await run(database)
  } finally {
    await deleteApp(app)
  }
}

const ACCOUNTS: { key: keyof PersonaUids; email: string }[] = [
  { key: 'parveen', email: PERSONAS[0].email },
  { key: 'tahira', email: PERSONAS[2].email },
  { key: 'saad', email: PERSONAS[3].email },
  { key: 'ayesha', email: PERSONAS[4].email },
  ...STAFF_ACCOUNTS.map((staff) => ({ key: staff.key, email: staff.email })),
]

async function deleteStale(db: Firestore, keep: Set<string>) {
  const extra: DocumentReference[] = []
  const homework = await getDocs(collection(db, 'homework'))
  const nested = await Promise.all(homework.docs.map(async (item) => {
    const submissions = await getDocs(collection(db, 'homework', item.id, 'submissions'))
    const messages = await Promise.all(submissions.docs.map((sub) => getDocs(collection(db, 'homework', item.id, 'threads', sub.id, 'messages'))))
    return { item, submissions: submissions.docs, messages: messages.flatMap((snap) => snap.docs) }
  }))
  for (const row of nested) {
    for (const message of row.messages) if (!keep.has(message.ref.path)) extra.push(message.ref)
    for (const sub of row.submissions) if (!keep.has(sub.ref.path)) extra.push(sub.ref)
    if (!keep.has(row.item.ref.path)) extra.push(row.item.ref)
  }
  const announcements = await getDocs(collection(db, 'announcements'))
  const reads = await Promise.all(announcements.docs.map((item) => getDocs(collection(db, 'announcements', item.id, 'reads'))))
  announcements.docs.forEach((item, index) => {
    for (const read of reads[index].docs) if (!keep.has(read.ref.path)) extra.push(read.ref)
    if (!keep.has(item.ref.path)) extra.push(item.ref)
  })
  for (const name of ['meetings', 'kudos', 'notes', 'attendance', 'marks', 'classes', 'students', 'auditLogs', 'schools']) {
    const snap = await getDocs(collection(db, name))
    for (const item of snap.docs) if (!keep.has(item.ref.path)) extra.push(item.ref)
  }
  const users = await getDocs(collection(db, 'users'))
  for (const item of users.docs) if (!keep.has(item.ref.path)) extra.push(item.ref)
  await commitChunks(db, extra.map((ref) => ({ ref, kind: 'delete' as const })))
}

export async function resetDemoData(db: Firestore, keepUid: string, passed?: Partial<PersonaUids>) {
  void passed
  const ids: PersonaUids = { ...DEFAULT_UIDS, imran: keepUid }
  const emailByUid = new Map<string, string>([[keepUid, PERSONAS[1].email]])
  for (const account of ACCOUNTS) {
    const uid = await accountUid(account.key, account.email)
    ids[account.key] = uid
    emailByUid.set(uid, account.email)
  }

  const bundle = buildBundle(new Date(), ids)
  const stamp = Date.now().toString(36)
  const ops = bundleWrites(bundle).map((op) => {
    const fresh = op.path.startsWith('kudos/') || op.path.startsWith('auditLogs/') || op.path.startsWith('notifications/') || op.path.includes('/messages/')
    const path = fresh ? `${op.path}_${stamp}` : op.path
    const data = path.startsWith('auditLogs/') ? { ...op.data, actorId: keepUid } : op.data
    return path === op.path && data === op.data ? op : { ...op, path, data }
  })
  const adminOps = ops.filter((op) => !op.asUid)
  await commitChunks(db, adminOps.map((op) => ({ ref: doc(db, op.path), data: op.data, kind: 'set' as const })))

  const roleByUid = new Map(Object.entries(bundle.users).map(([id, user]) => [id, user.role]))
  const phases = [
    ops.filter((op) => op.asUid && roleByUid.get(op.asUid) !== 'student' && !op.path.includes('/messages/')),
    ops.filter((op) => op.asUid && (roleByUid.get(op.asUid) === 'student' || op.path.includes('/messages/'))),
  ]
  for (const phase of phases) {
    const grouped = new Map<string, WriteOp[]>()
    for (const op of phase) grouped.set(op.asUid ?? '', [...(grouped.get(op.asUid ?? '') ?? []), op])
    for (const [owner, rows] of grouped) {
      const email = emailByUid.get(owner)
      if (!email) throw new Error(`No login for ${owner}, so their diary rows cannot be written.`)
      await asAccount(owner.slice(0, 8), email, (database) => commitChunks(database, rows.map((op) => ({ ref: doc(database, op.path), data: op.data, kind: 'set' as const }))))
    }
  }

  const keep = new Set(ops.map((op) => op.path))
  await deleteStale(db, keep)
  const keepNotices = new Set(ops.filter((op) => op.path.startsWith('notifications/')).map((op) => op.path.split('/')[1]))
  for (const [uid, email] of emailByUid) {
    await asAccount(`n-${uid.slice(0, 6)}`, email, async (database) => {
      const snap = await getDocs(query(collection(database, 'notifications'), where('uid', '==', uid)))
      await commitChunks(database, snap.docs.filter((item) => !keepNotices.has(item.id)).map((item) => ({ ref: item.ref, kind: 'delete' as const })))
    })
  }
  return ops.length
}
