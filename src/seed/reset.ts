import { deleteApp, getApp, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, initializeFirestore, query, where, writeBatch, type DocumentReference, type Firestore } from 'firebase/firestore'
import { buildBundle, DEFAULT_UIDS, STAFF_ACCOUNTS, type PersonaUids } from './bundle'
import { bundleWrites, type WriteOp } from './writes'
import { DEMO_PASSWORD, PERSONAS } from '../lib/types'

function useEmulator() {
  const fromProcess = typeof process !== 'undefined' && Boolean(process.env?.FIRESTORE_EMULATOR_HOST || process.env?.FIREBASE_AUTH_EMULATOR_HOST)
  const fromVite = typeof import.meta !== 'undefined' && import.meta.env?.VITE_USE_EMULATORS === 'true'
  return fromProcess || fromVite
}

function quotaMessage(error: unknown) {
  const code = typeof error === 'object' && error && 'code' in error ? String((error as { code: string }).code) : ''
  const message = error instanceof Error ? error.message : String(error)
  if (code === 'resource-exhausted' || message.includes('RESOURCE_EXHAUSTED') || message.includes('Spark daily write quota')) {
    return 'Firestore write quota is exhausted (RESOURCE_EXHAUSTED). The Spark plan allows 20,000 writes a day. Wait for the quota to reset, then seed again.'
  }
  return null
}

async function commitChunks(database: Firestore, ops: { ref: DocumentReference; data?: Record<string, unknown>; kind: 'set' | 'delete' }[]) {
  for (let index = 0; index < ops.length; index += 40) {
    const batch = writeBatch(database)
    for (const op of ops.slice(index, index + 40)) {
      if (op.kind === 'delete') batch.delete(op.ref)
      else batch.set(op.ref, op.data ?? {})
    }
    try {
      await Promise.race([
        batch.commit(),
        new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Firestore writes stalled. This usually means the Spark daily write quota is exhausted (RESOURCE_EXHAUSTED). Wait for the quota to reset, then seed again.')), 45000)
        }),
      ])
    } catch (error) {
      const quota = quotaMessage(error)
      if (quota) throw new Error(quota)
      throw error
    }
  }
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).filter(([, item]) => item !== undefined).sort(([left], [right]) => left.localeCompare(right))
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

const appendOnly = (path: string) => path.startsWith('kudos/') || path.startsWith('auditLogs/') || path.includes('/messages/')

async function planWrites(database: Firestore, ops: WriteOp[]) {
  const keep: WriteOp[] = []
  const stale: string[] = []
  for (let index = 0; index < ops.length; index += 40) {
    const slice = ops.slice(index, index + 40)
    const snaps = await Promise.all(slice.map(async (op) => {
      try {
        return await getDoc(doc(database, op.path))
      } catch (error) {
        const quota = quotaMessage(error)
        if (quota) throw new Error(quota)
        return null
      }
    }))
    slice.forEach((op, offset) => {
      const snap = snaps[offset]
      if (snap?.exists() && canonical(snap.data()) === canonical(op.data)) return
      if (snap?.exists() && appendOnly(op.path)) stale.push(op.path)
      keep.push(op)
    })
  }
  return { keep, stale }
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
  for (const name of ['meetings', 'kudos', 'notes', 'attendance', 'marks', 'classes', 'students', 'auditLogs', 'schools', 'diaryCards', 'classSummary', 'schoolSummary']) {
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
  const ops = bundleWrites(bundle).map((op) => (
    op.path.startsWith('auditLogs/') ? { ...op, data: { ...op.data, actorId: keepUid } } : op
  ))
  const notices = ops.filter((op) => op.path.startsWith('notifications/'))
  const planned = await planWrites(db, ops.filter((op) => !op.path.startsWith('notifications/')))
  if (planned.stale.length) {
    await commitChunks(db, planned.stale.map((path) => ({ ref: doc(db, path), kind: 'delete' as const })))
  }
  const skipNotice = new Set<string>()
  const byRecipient = new Map<string, WriteOp[]>()
  for (const op of notices) byRecipient.set(String(op.data.uid ?? ''), [...(byRecipient.get(String(op.data.uid ?? '')) ?? []), op])
  for (const [uid, rows] of byRecipient) {
    const email = emailByUid.get(uid)
    if (!email) continue
    await asAccount(`nread-${uid.slice(0, 6)}`, email, async (database) => {
      const drop: DocumentReference[] = []
      for (const op of rows) {
        try {
          const snap = await getDoc(doc(database, op.path))
          if (snap.exists() && canonical(snap.data()) === canonical(op.data)) skipNotice.add(op.path)
          else if (snap.exists()) drop.push(doc(database, op.path))
        } catch (error) {
          const quota = quotaMessage(error)
          if (quota) throw new Error(quota)
        }
      }
      if (drop.length) await commitChunks(database, drop.map((ref) => ({ ref, kind: 'delete' as const })))
    })
  }
  const writable = [...planned.keep, ...notices.filter((op) => !skipNotice.has(op.path))]
  const adminOps = writable.filter((op) => !op.asUid)
  await commitChunks(db, adminOps.map((op) => ({ ref: doc(db, op.path), data: op.data, kind: 'set' as const })))

  const roleByUid = new Map(Object.entries(bundle.users).map(([id, user]) => [id, user.role]))
  const phases = [
    writable.filter((op) => op.asUid && roleByUid.get(op.asUid) !== 'student' && !op.path.includes('/messages/')),
    writable.filter((op) => op.asUid && (roleByUid.get(op.asUid) === 'student' || op.path.includes('/messages/'))),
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
