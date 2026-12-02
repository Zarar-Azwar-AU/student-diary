import { onAuthStateChanged, type User } from 'firebase/auth'
import { auth, useEmulators } from './firebaseAuth'
import { firebaseConfig } from './firebaseConfig'
import { writeCachedProfile } from './snapshot'
import { SCHOOL_ID, type UserProfile } from './types'

export interface PrimeSnapshot {
  uid: string
  profile: UserProfile
  summary: Record<string, unknown> | null
  briefs: Record<string, unknown>[]
  cards: Record<string, unknown>[]
}

type Listener = (snap: PrimeSnapshot | null) => void

let current: PrimeSnapshot | null = null
const listeners = new Set<Listener>()

export function readPrime(uid: string | null): PrimeSnapshot | null {
  if (!uid || current?.uid !== uid) return null
  return current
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

function decodeDocument(body: { name?: string; fields?: Record<string, RestValue> } | null): Record<string, unknown> | null {
  if (!body?.fields) return null
  const id = body.name?.split('/').pop() ?? ''
  return { id, ...(decode({ mapValue: { fields: body.fields } }) as Record<string, unknown>) }
}

function root() {
  const project = firebaseConfig.projectId
  if (useEmulators) return `http://127.0.0.1:8080/v1/projects/${project}/databases/(default)/documents`
  return `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`
}

async function restGet(token: string, path: string) {
  const response = await fetch(`${root()}/${path}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!response.ok) return null
  return decodeDocument(await response.json() as { name?: string; fields?: Record<string, RestValue> })
}

async function restQuery(token: string, collectionId: string, field: string, op: 'EQUAL' | 'ARRAY_CONTAINS' | 'IN', value: unknown) {
  const encoded = op === 'IN'
    ? { arrayValue: { values: (value as string[]).map((item) => ({ stringValue: item })) } }
    : { stringValue: String(value) }
  const response = await fetch(`${root()}:runQuery`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: { fieldFilter: { field: { fieldPath: field }, op, value: encoded } },
        limit: 12,
      },
    }),
  })
  if (!response.ok) return []
  const rows = await response.json() as { document?: { name?: string; fields?: Record<string, RestValue> } }[]
  return rows.flatMap((row) => {
    const decoded = decodeDocument(row.document ?? null)
    return decoded ? [decoded] : []
  })
}

async function load(user: User): Promise<PrimeSnapshot | null> {
  const token = await user.getIdToken()
  const profileDoc = await restGet(token, `users/${user.uid}`)
  if (!profileDoc || typeof profileDoc.role !== 'string') return null
  const profile = profileDoc as unknown as UserProfile
  writeCachedProfile(user.uid, profile)
  const role = profile.role
  let summary: Record<string, unknown> | null = null
  let briefs: Record<string, unknown>[] = []
  let cards: Record<string, unknown>[] = []
  if (role === 'principal') summary = await restGet(token, `schoolSummary/${SCHOOL_ID}`)
  else if (role === 'teacher' && profile.classIds[0]) summary = await restGet(token, `classSummary/${profile.classIds[0]}`)
  else if (role === 'admin') summary = await restGet(token, `schools/${SCHOOL_ID}`)
  else if (role === 'student' && profile.studentId) {
    const [brief, found] = await Promise.all([
      restGet(token, `familyBrief/${profile.studentId}`),
      restQuery(token, 'diaryCards', 'studentId', 'EQUAL', profile.studentId),
    ])
    briefs = brief ? [brief] : []
    cards = found
  } else if (role === 'parent' && profile.childIds.length) {
    const [foundBriefs, foundCards] = await Promise.all([
      restQuery(token, 'familyBrief', 'parentUids', 'ARRAY_CONTAINS', user.uid),
      restQuery(token, 'diaryCards', 'studentId', 'IN', profile.childIds.slice(0, 10)),
    ])
    briefs = foundBriefs
    cards = foundCards
  }
  return { uid: user.uid, profile, summary, briefs, cards }
}

let primeTicket = 0
onAuthStateChanged(auth, (user) => {
  const ticket = ++primeTicket
  if (!user) {
    publish(null)
    return
  }
  void load(user).then((snap) => {
    if (ticket !== primeTicket || !snap) return
    publish(snap)
  }).catch(() => undefined)
})
