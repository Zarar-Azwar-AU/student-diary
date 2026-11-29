import { initializeApp, getApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDocs, getFirestore, writeBatch, type DocumentReference, type Firestore } from 'firebase/firestore'
import { buildBundle, DEFAULT_UIDS, STAFF_ACCOUNTS, type PersonaUids } from './bundle'
import { bundleWrites, type WriteOp } from './writes'
import { DEMO_PASSWORD, PERSONAS } from '../lib/types'

const DEMO_EMAILS = new Set([
  ...PERSONAS.map((persona) => persona.email),
  ...STAFF_ACCOUNTS.map((staff) => staff.email),
])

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

async function teacherDatabase(label: string, email: string) {
  const app = initializeApp(getApp().options, `reset-${label}-${Date.now()}`)
  const auth = getAuth(app)
  const database = getFirestore(app)
  if (useEmulator()) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(database, '127.0.0.1', 8080)
  }
  const cred = await signInWithEmailAndPassword(auth, email, DEMO_PASSWORD)
  return { database, uid: cred.user.uid }
}

export async function resetDemoData(db: Firestore, keepUid: string, uids?: Partial<PersonaUids>) {
  const existing = await getDocs(collection(db, 'users'))
  const byEmail = new Map(existing.docs.map((item) => [String(item.data().email), item.id]))
  const ids: PersonaUids = { ...DEFAULT_UIDS, ...uids, imran: keepUid }
  ids.parveen = uids?.parveen || byEmail.get(PERSONAS[0].email) || DEFAULT_UIDS.parveen
  ids.tahira = uids?.tahira || byEmail.get(PERSONAS[2].email) || DEFAULT_UIDS.tahira
  ids.saad = uids?.saad || byEmail.get(PERSONAS[3].email) || DEFAULT_UIDS.saad
  ids.ayesha = uids?.ayesha || byEmail.get(PERSONAS[4].email) || DEFAULT_UIDS.ayesha
  for (const staff of STAFF_ACCOUNTS) ids[staff.key] = uids?.[staff.key] || byEmail.get(staff.email) || DEFAULT_UIDS[staff.key]

  const homework = await getDocs(collection(db, 'homework'))
  const announcements = await getDocs(collection(db, 'announcements'))
  const submissionSnaps = await Promise.all(homework.docs.map((item) => getDocs(collection(db, 'homework', item.id, 'submissions'))))
  const messageSnaps = await Promise.all(submissionSnaps.flatMap((snap) => snap.docs.map((sub) => {
    const homeworkId = sub.ref.parent.parent?.id ?? ''
    return getDocs(collection(db, 'homework', homeworkId, 'threads', sub.id, 'messages'))
  })))
  const messages = messageSnaps.flatMap((snap) => snap.docs.map((row) => row.ref))
  const submissionRefs = submissionSnaps.flatMap((snap) => snap.docs.map((row) => row.ref))
  const reads = (await Promise.all(announcements.docs.map((item) => getDocs(collection(db, 'announcements', item.id, 'reads'))))).flatMap((snap) => snap.docs.map((row) => row.ref))
  const topNames = ['notifications', 'meetings', 'kudos', 'notes', 'attendance', 'marks', 'announcements', 'homework', 'students', 'classes', 'auditLogs', 'schools']
  const tops = (await Promise.all(topNames.map((name) => getDocs(collection(db, name))))).flatMap((snap) => snap.docs.map((row) => row.ref))
  const extraUsers = existing.docs.filter((item) => item.id !== keepUid && !DEMO_EMAILS.has(String(item.data().email))).map((item) => item.ref)
  const deletes = [
    ...messages,
    ...submissionRefs,
    ...reads,
    ...tops,
    ...extraUsers,
  ]
  await commitChunks(db, deletes.map((ref) => ({ ref, kind: 'delete' as const })))

  const bundle = buildBundle(new Date(), ids)
  const ops = bundleWrites(bundle).map((op) => op.path.startsWith('auditLogs/') ? { ...op, data: { ...op.data, actorId: keepUid } } : op)
  const adminOps = ops.filter((op) => !op.asUid)
  await commitChunks(db, adminOps.map((op) => ({ ref: doc(db, op.path), data: op.data, kind: 'set' as const })))

  const emailByUid = new Map(Object.entries(bundle.users).map(([id, user]) => [id, user.email]))
  const roleByUid = new Map(Object.entries(bundle.users).map(([id, user]) => [id, user.role]))
  const phases = [
    ops.filter((op) => op.asUid && roleByUid.get(op.asUid) !== 'student' && !op.path.includes('/messages/')),
    ops.filter((op) => op.asUid && (roleByUid.get(op.asUid) === 'student' || op.path.includes('/messages/'))),
  ]
  for (const phase of phases) {
    const grouped = new Map<string, WriteOp[]>()
    for (const op of phase) {
      const owner = op.asUid ?? ''
      grouped.set(owner, [...(grouped.get(owner) ?? []), op])
    }
    for (const [owner, rows] of grouped) {
      const email = emailByUid.get(owner)
      if (!email) throw new Error(`No login for ${owner}, so their diary rows cannot be written.`)
      const session = await teacherDatabase(owner.slice(0, 12), email)
      await commitChunks(session.database, rows.map((op) => ({ ref: doc(session.database, op.path), data: op.data, kind: 'set' as const })))
    }
  }
  return ops.length
}
