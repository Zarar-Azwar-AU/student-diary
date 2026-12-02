const KEY = 'diary-rest-429'
const TTL_MS = 30 * 60 * 1000

export interface RestStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function browserStorage(): RestStorage | null {
  if (typeof localStorage === 'undefined') return null
  return localStorage
}

export function restCoolingDown(now = Date.now(), storage: RestStorage | null = browserStorage()) {
  if (!storage) return false
  const until = Number(storage.getItem(KEY) || 0)
  return Number.isFinite(until) && until > now
}

export function noteRestLimited(now = Date.now(), storage: RestStorage | null = browserStorage()) {
  storage?.setItem(KEY, String(now + TTL_MS))
}

export async function fetchDiaryRest(url: string, token: string, fetchImpl: typeof fetch = fetch, storage: RestStorage | null = browserStorage()) {
  if (restCoolingDown(Date.now(), storage)) return { ok: false, status: 0, skipped: true, body: null as unknown }
  const response = await fetchImpl(url, { headers: { Authorization: `Bearer ${token}` } })
  if (response.status === 429 || !response.ok) {
    if (response.status === 429) noteRestLimited(Date.now(), storage)
    return { ok: false, status: response.status, skipped: false, body: null as unknown }
  }
  return { ok: true, status: response.status, skipped: false, body: await response.json() }
}

export function beginScreenRead(input: { startSdk: () => void; startRest: () => Promise<unknown>; storage?: RestStorage | null }) {
  input.startSdk()
  if (restCoolingDown(Date.now(), input.storage ?? browserStorage())) return Promise.resolve('skipped' as const)
  return input.startRest().then(() => 'rest' as const).catch(() => 'fallback' as const)
}
