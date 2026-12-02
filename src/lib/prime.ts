import { onAuthStateChanged, type User } from 'firebase/auth'
import { auth, useEmulators } from './firebaseAuth'
import { firebaseConfig } from './firebaseConfig'
import { fetchDiaryRest, restCoolingDown } from './restGate'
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

async function restGet(token: string, path: string) {
  const result = await fetchDiaryRest(`${root()}/${path}`, token)
  if (result.skipped || result.status === 429) return { limited: true, missing: false, doc: null as Record<string, unknown> | null }
  if (result.status === 404) return { limited: false, missing: true, doc: null }
  if (!result.ok || !result.body) return { limited: false, missing: false, doc: null }
  return { limited: false, missing: false, doc: decodeDocument(result.body as RestDocument) }
}

function summaryPath(profile: UserProfile) {
  if (profile.role === 'principal') return `schoolSummary/${SCHOOL_ID}`
  if (profile.role === 'teacher' && profile.classIds[0]) return `classSummary/${profile.classIds[0]}`
  if (profile.role === 'admin') return `schools/${SCHOOL_ID}`
  if (profile.role === 'student' && profile.studentId) return `familyBrief/${profile.studentId}`
  return null
}

async function load(user: User): Promise<PrimeResult> {
  if (sdkWon || restCoolingDown()) return 'fallback'
  performance.mark('diary:token-start')
  const token = await user.getIdToken()
  performance.mark('diary:token')
  if (sdkWon || restCoolingDown()) return 'fallback'
  const cached = readCachedProfile()
  const known = cached?.uid === user.uid ? cached.profile : null
  const extra = known ? summaryPath(known) : null
  const [profileResult, summaryResult] = await Promise.all([
    restGet(token, `users/${user.uid}`),
    extra ? restGet(token, extra) : Promise.resolve(null),
  ])
  performance.mark('diary:profile-rest')
  performance.mark('diary:today-rest')
  if (sdkWon || profileResult.limited || summaryResult?.limited) return 'fallback'
  if (profileResult.missing) return 'missing'
  const profileDoc = profileResult.doc
  if (!profileDoc || typeof profileDoc.role !== 'string') return 'fallback'
  const profile = profileDoc as unknown as UserProfile
  writeCachedProfile(user.uid, profile)
  let summary = profile.role === known?.role ? summaryResult?.doc ?? null : null
  if ((!known || profile.role !== known.role) && !restCoolingDown()) {
    const path = summaryPath(profile)
    if (path) {
      const again = await restGet(token, path)
      if (again.limited || sdkWon) return 'fallback'
      summary = again.doc
    }
  }
  const briefs = profile.role === 'student' && summary ? [summary] : []
  if (profile.role === 'student') summary = null
  if (sdkWon) return 'fallback'
  publish({ uid: user.uid, profile, summary, briefs, cards: [] })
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
