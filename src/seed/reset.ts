import { collection, deleteDoc, doc, getDocs, writeBatch, type Firestore } from 'firebase/firestore'
import { buildBundle, DEFAULT_UIDS, type PersonaUids } from './bundle'
import { bundleWrites } from './writes'
import { PERSONAS } from '../lib/types'

async function wipe(db: Firestore, name: string) {
  const snap = await getDocs(collection(db, name))
  for (const item of snap.docs) {
    if (name === 'homework') {
      const submissions = await getDocs(collection(db, 'homework', item.id, 'submissions'))
      for (const sub of submissions.docs) {
        const messages = await getDocs(collection(db, 'homework', item.id, 'threads', sub.id, 'messages'))
        for (const message of messages.docs) await deleteDoc(message.ref)
        await deleteDoc(sub.ref)
      }
    }
    if (name === 'announcements') {
      const reads = await getDocs(collection(db, 'announcements', item.id, 'reads'))
      for (const read of reads.docs) await deleteDoc(read.ref)
    }
    await deleteDoc(item.ref)
  }
}

export async function resetDemoData(db: Firestore, keepUid: string, uids?: Partial<PersonaUids>) {
  const existing = await getDocs(collection(db, 'users'))
  const byEmail = new Map(existing.docs.map((item) => [String(item.data().email), item.id]))
  const ids: PersonaUids = {
    parveen: uids?.parveen || byEmail.get(PERSONAS[0].email) || DEFAULT_UIDS.parveen,
    imran: keepUid,
    tahira: uids?.tahira || byEmail.get(PERSONAS[2].email) || DEFAULT_UIDS.tahira,
    saad: uids?.saad || byEmail.get(PERSONAS[3].email) || DEFAULT_UIDS.saad,
    ayesha: uids?.ayesha || byEmail.get(PERSONAS[4].email) || DEFAULT_UIDS.ayesha,
  }
  for (const name of ['notifications', 'meetings', 'kudos', 'notes', 'attendance', 'announcements', 'homework', 'students', 'classes', 'auditLogs', 'users', 'schools']) {
    if (name === 'users') {
      const snap = await getDocs(collection(db, name))
      for (const item of snap.docs) if (item.id !== keepUid) await deleteDoc(item.ref)
      continue
    }
    await wipe(db, name)
  }
  const ops = bundleWrites(buildBundle(new Date(), ids)).map((op) => op.path.startsWith('auditLogs/') ? { ...op, data: { ...op.data, actorId: keepUid } } : op)
  for (let index = 0; index < ops.length; index += 400) {
    const batch = writeBatch(db)
    for (const op of ops.slice(index, index + 400)) batch.set(doc(db, op.path), op.data)
    await batch.commit()
  }
  return ops.length
}
