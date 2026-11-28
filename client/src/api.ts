import { DEMO_USER_HEADER } from '../../shared/constants'

const STORAGE_KEY = 'student-diary-demo-user'

export class ApiError extends Error {
  status: number
  details?: unknown

  constructor(message: string, status: number, details?: unknown) {
    super(message)
    this.status = status
    this.details = details
  }
}

export function demoUserId(): string | null {
  return localStorage.getItem(STORAGE_KEY)
}

export function setDemoUserId(id: string | null): void {
  if (id) localStorage.setItem(STORAGE_KEY, id)
  else localStorage.removeItem(STORAGE_KEY)
}

export async function api<T>(path: string, options?: { method?: string; body?: unknown }): Promise<T> {
  const headers = new Headers({ accept: 'application/json' })
  const userId = demoUserId()
  if (userId) headers.set(DEMO_USER_HEADER, userId)
  if (options?.body !== undefined) headers.set('content-type', 'application/json')
  const base = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
  const response = await fetch(`${base}${path}`, {
    method: options?.method ?? 'GET',
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  })
  const payload = (await response.json().catch(() => null)) as {
    data?: T
    error?: { message?: string; details?: unknown }
  } | null
  if (!response.ok) {
    throw new ApiError(payload?.error?.message ?? 'The request failed.', response.status, payload?.error?.details)
  }
  return payload?.data as T
}

export function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
      reject(new Error('Use a JPG, PNG, GIF, or WEBP image.'))
      return
    }
    if (file.size > 1024 * 1024) {
      reject(new Error('Selected file exceeds the 1 MB limit. Please compress it before attaching.'))
      return
    }
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('The image could not be read.'))
    reader.readAsDataURL(file)
  })
}
