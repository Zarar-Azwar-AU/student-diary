import type { SchoolData } from './school'
import type { UserProfile } from './types'

const VERSION = 1
const profileKey = 'diary-profile-v1'
const dataKey = (uid: string) => `diary-data-v1:${uid}`

export interface CachedProfile {
  version: number
  uid: string
  profile: UserProfile
}

export function readCachedProfile(): CachedProfile | null {
  try {
    const raw = localStorage.getItem(profileKey)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CachedProfile
    if (parsed.version !== VERSION || !parsed.uid || !parsed.profile?.role) return null
    return parsed
  } catch {
    return null
  }
}

export function writeCachedProfile(uid: string, profile: UserProfile) {
  const payload: CachedProfile = { version: VERSION, uid, profile }
  localStorage.setItem(profileKey, JSON.stringify(payload))
}

export function readDiaryCache(uid: string | null): SchoolData | null {
  if (!uid) return null
  try {
    const raw = localStorage.getItem(dataKey(uid))
    if (!raw) return null
    const parsed = JSON.parse(raw) as { version: number; data: SchoolData }
    if (parsed.version !== VERSION || !parsed.data) return null
    return parsed.data
  } catch {
    return null
  }
}

export function writeDiaryCache(uid: string, data: SchoolData) {
  try {
    localStorage.setItem(dataKey(uid), JSON.stringify({ version: VERSION, data }))
  } catch {
    /* quota */
  }
}

export function clearDiaryCache() {
  const drop: string[] = []
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index)
    if (key && (key === profileKey || key.startsWith('diary-data-v1:'))) drop.push(key)
  }
  for (const key of drop) localStorage.removeItem(key)
}
