import { onAuthStateChanged, type User } from 'firebase/auth'
import { auth, useEmulators } from './firebaseAuth'
import { firebaseConfig } from './firebaseConfig'
import { readCachedProfile, writeCachedProfile } from './snapshot'
import { SCHOOL_ID, type UserProfile } from './types'

export interface PrimeSnapshot {
  uid: string
  profile: UserProfile
  summary: Record<string, unknown> | null
  briefs: Record<string, unknown>[]
  cards: Record<string, unknown>[]
}

export type PrimeResult = 'ready' | 'missing' | 'fallback'

type Listener = (snap: PrimeSnapshot | null) => void

let current: PrimeSnapshot | null = null
let attempt: Promise<PrimeResult> = Promise.resolve('fallback')
let sdkWon = false
const listeners = new Set<Listener>()

export function readPrime(uid: string | null): PrimeSnapshot | null {
  if (!uid || current?.uid !== uid) return null
  return current
}

export function waitForPrime() {
  return attempt
}

export function noteSdkDelivered() {
  sdkWon = true
}

export function subscribePrime(listener: Listener) {
  listener(current)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function publish(next: PrimeSnapshot | null) {
  current = next
  for (const listener of listeners) listener(next)
}

interface RestValue {
  stringValue?: string
  integerValue?: string
  doubleValue?: number
  booleanValue?: boolean
  nullValue?: null
  timestampValue?: string
  mapValue?: { fields?: Record<string, RestValue> }
  arrayValue?: { values?: RestValue[] }
}

interface RestDocument {
  name?: string
  fields?: Record<string, RestValue>
}

function decode(value: RestValue): unknown {
  if ('stringValue' in value && value.stringValue !== undefined) return value.stringValue
  if ('integerValue' in value && value.integerValue !== undefined) return Number(value.integerValue)
  if ('doubleValue' in value && value.doubleValue !== undefined) return value.doubleValue
  if ('booleanValue' in value && value.booleanValue !== undefined) return value.booleanValue
  if ('timestampValue' in value && value.timestampValue !== undefined) return value.timestampValue
  if ('nullValue' in value) return null
  if (value.mapValue) {
    const fields: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value.mapValue.fields ?? {})) fields[key] = decode(item)
    return fields
  }
  if (value.arrayValue) return (value.arrayValue.values ?? []).map((item) => decode(item))
  return null
}

function decodeDocument(body: RestDocument | null): Record<string, unknown> | null {
  if (!body?.fields || !body.name) return null
  const id = body.name.split('/').pop() ?? ''
  return { id, path: body.name, ...(decode({ mapValue: { fields: body.fields } }) as Record<string, unknown>) }
}

function root() {
  const project = firebaseConfig.projectId
  if (useEmulators) return `http://127.0.0.1:8080/v1/projects/${project}/databases/(default)/documents`
  return `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function send(token: string, url: string, init: RequestInit, attemptNo = 0): Promise<Response> {
  if (sdkWon) throw new Error('sdk-delivered')
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  })
  if (response.status === 429 && attemptNo < 3) {
    await delay(400 * 2 ** attemptNo)
    if (sdkWon) throw new Error('sdk-delivered')
    return send(token, url, init, attemptNo + 1)
  }
  return response
}

async function batchGet(token: string, paths: string[]) {
  const prefix = `projects/${firebaseConfig.projectId}/databases/(default)/documents`
  const response = await send(token, `${root()}:batchGet`, {
    method: 'POST',
    body: JSON.stringify({ documents: paths.map((path) => `${prefix}/${path}`) }),
  })
  if (!response.ok) return { ok: false as const, docs: [] as Record<string, unknown>[], missing: [] as string[] }
  const body = await response.json() as { found?: RestDocument[]; missing?: string[] } | { found?: RestDocument; missing?: string }[]
  const rows: { found?: RestDocument; missing?: string }[] = Array.isArray(body)
    ? body
    : [
      ...(body.found ?? []).map((found) => ({ found })),
      ...(body.missing ?? []).map((missing) => ({ missing })),
    ]
  const docs: Record<string, unknown>[] = []
  const missing: string[] = []
  for (const row of rows) {
    if (row.found) {
      const decoded = decodeDocument(row.found)
      if (decoded) docs.push(decoded)
    } else if (typeof row.missing === 'string') missing.push(row.missing)
  }
  return { ok: true as const, docs, missing }
}

async function restQuery(token: string, collectionId: string, field: string, op: 'EQUAL' | 'ARRAY_CONTAINS' | 'IN', value: unknown) {
  const encoded = op === 'IN'
    ? { arrayValue: { values: (value as string[]).map((item) => ({ stringValue: item })) } }
    : { stringValue: String(value) }
  const response = await send(token, `${root()}:runQuery`, {
    method: 'POST',
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: { fieldFilter: { field: { fieldPath: field }, op, value: encoded } },
        limit: 12,
      },
    }),
  })
  if (!response.ok) return []
  const rows = await response.json() as { document?: RestDocument }[]
  return rows.flatMap((row) => {
    const decoded = decodeDocument(row.document ?? null)
    return decoded ? [decoded] : []
  })
}

function summaryPath(profile: UserProfile) {
  if (profile.role === 'principal') return `schoolSummary/${SCHOOL_ID}`
  if (profile.role === 'teacher' && profile.classIds[0]) return `classSummary/${profile.classIds[0]}`
  if (profile.role === 'admin') return `schools/${SCHOOL_ID}`
  if (profile.role === 'student' && profile.studentId) return `familyBrief/${profile.studentId}`
  return null
}

async function familyReads(token: string, profile: UserProfile, uid: string) {
  if (profile.role === 'student' && profile.studentId) {
    const cards = await restQuery(token, 'diaryCards', 'studentId', 'EQUAL', profile.studentId)
    return { briefs: [] as Record<string, unknown>[], cards }
  }
  if (profile.role === 'parent' && profile.childIds.length) {
    const [briefs, cards] = await Promise.all([
      restQuery(token, 'familyBrief', 'parentUids', 'ARRAY_CONTAINS', uid),
      restQuery(token, 'diaryCards', 'studentId', 'IN', profile.childIds.slice(0, 10)),
    ])
    return { briefs, cards }
  }
  return { briefs: [] as Record<string, unknown>[], cards: [] as Record<string, unknown>[] }
}

function docFor(docs: Record<string, unknown>[], path: string) {
  return docs.find((item) => String(item.path ?? '').endsWith(`/${path}`)) ?? null
}

function snapshotFrom(profile: UserProfile, docs: Record<string, unknown>[], family: { briefs: Record<string, unknown>[]; cards: Record<string, unknown>[] }) {
  const path = summaryPath(profile)
  const summary = path && profile.role !== 'student' ? docFor(docs, path) : null
  const brief = profile.role === 'student' && path ? docFor(docs, path) : null
  return {
    summary,
    briefs: brief ? [brief] : family.briefs,
    cards: family.cards,
  }
}

async function loadFresh(token: string, uid: string, profile: UserProfile): Promise<PrimeResult> {
  const path = summaryPath(profile)
  const [batched, family] = await Promise.all([
    path && profile.role !== 'parent' ? batchGet(token, [path]) : Promise.resolve({ ok: true as const, docs: [] as Record<string, unknown>[], missing: [] as string[] }),
    profile.role === 'student' || profile.role === 'parent' ? familyReads(token, profile, uid) : Promise.resolve({ briefs: [] as Record<string, unknown>[], cards: [] as Record<string, unknown>[] }),
  ])
  performance.mark('diary:today-rest')
  if (!batched.ok || sdkWon) return 'fallback'
  const packed = snapshotFrom(profile, batched.docs, family)
  publish({ uid, profile, ...packed })
  return 'ready'
}

async function load(user: User): Promise<PrimeResult> {
  if (sdkWon) return 'fallback'
  performance.mark('diary:token-start')
  const token = await user.getIdToken()
  performance.mark('diary:token')
  if (sdkWon) return 'fallback'
  const cached = readCachedProfile()
  const known = cached?.uid === user.uid ? cached.profile : null
  if (!known) {
    const profileBatch = await batchGet(token, [`users/${user.uid}`])
    performance.mark('diary:profile-rest')
    if (!profileBatch.ok || sdkWon) return 'fallback'
    if (profileBatch.missing.some((name) => name.endsWith(`/users/${user.uid}`))) return 'missing'
    const profileDoc = docFor(profileBatch.docs, `users/${user.uid}`)
    if (!profileDoc || typeof profileDoc.role !== 'string') return 'fallback'
    const profile = profileDoc as unknown as UserProfile
    writeCachedProfile(user.uid, profile)
    return loadFresh(token, user.uid, profile)
  }
  const path = summaryPath(known)
  const [batched, family] = await Promise.all([
    batchGet(token, [`users/${user.uid}`, ...(path ? [path] : [])]),
    known.role === 'student' || known.role === 'parent' ? familyReads(token, known, user.uid) : Promise.resolve({ briefs: [] as Record<string, unknown>[], cards: [] as Record<string, unknown>[] }),
  ])
  performance.mark('diary:rest-batch')
  performance.mark('diary:profile-rest')
  performance.mark('diary:today-rest')
  if (!batched.ok || sdkWon) return 'fallback'
  if (batched.missing.some((name) => name.endsWith(`/users/${user.uid}`))) return 'missing'
  const profileDoc = docFor(batched.docs, `users/${user.uid}`)
  if (!profileDoc || typeof profileDoc.role !== 'string') return 'fallback'
  const profile = profileDoc as unknown as UserProfile
  writeCachedProfile(user.uid, profile)
  if (profile.role !== known.role) return loadFresh(token, user.uid, profile)
  const packed = snapshotFrom(profile, batched.docs, family)
  publish({ uid: user.uid, profile, ...packed })
  return 'ready'
}

let primeTicket = 0
onAuthStateChanged(auth, (user) => {
  const ticket = ++primeTicket
  sdkWon = false
  if (!user) {
    publish(null)
    attempt = Promise.resolve('fallback')
    return
  }
  attempt = load(user).then((result) => (ticket === primeTicket ? result : 'fallback')).catch(() => 'fallback')
})
