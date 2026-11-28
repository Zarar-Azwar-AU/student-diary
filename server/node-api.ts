import { handleRequest } from '../worker/src/app'
import { createMemoryRepo } from '../worker/src/db/memory'
import type { Repo } from '../worker/src/db/repo'

export interface NodeApiRequest {
  method?: string
  url?: string
  headers: Record<string, string | string[] | undefined>
  body?: unknown
  query?: Record<string, string | string[] | undefined>
}

export interface NodeApiResponse {
  status(code: number): NodeApiResponse
  setHeader(name: string, value: string | string[]): void
  send(body: Buffer | string): void
}

let repoPromise: Promise<Repo> | null = null

export function getDemoRepo(): Promise<Repo> {
  if (!repoPromise) {
    repoPromise = (async () => {
      const repo = createMemoryRepo()
      const settings = await repo.getSettings()
      if (!settings?.ready) await repo.reset()
      return repo
    })()
  }
  return repoPromise
}

function headerValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value.join(', ')
  return value
}

function requestBody(req: NodeApiRequest): string | undefined {
  if (req.method === 'GET' || req.method === 'HEAD' || req.body == null || req.body === '') return undefined
  if (typeof req.body === 'string') return req.body
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8')
  return JSON.stringify(req.body)
}

function apiPath(req: NodeApiRequest): string {
  const raw = req.url || '/'
  const parsed = new URL(raw, 'https://student-diary.local')
  if (parsed.pathname === '/api' || parsed.pathname.startsWith('/api/')) return parsed.pathname + parsed.search
  const slug = req.query?.path
  const parts = Array.isArray(slug) ? slug : typeof slug === 'string' && slug ? [slug] : []
  const pathname = parts.length ? `/api/${parts.map((part) => encodeURIComponent(part)).join('/')}` : parsed.pathname
  return pathname + parsed.search
}

export async function toWebRequest(req: NodeApiRequest): Promise<Request> {
  const host = headerValue(req.headers.host) || 'student-diary.vercel.app'
  const url = new URL(apiPath(req), `https://${host}`)
  const headers = new Headers()
  for (const [key, value] of Object.entries(req.headers)) {
    const joined = headerValue(value)
    if (joined !== undefined) headers.set(key, joined)
  }
  const body = requestBody(req)
  return new Request(url, {
    method: req.method || 'GET',
    headers,
    body,
  })
}

export async function handleNode(req: NodeApiRequest, res: NodeApiResponse): Promise<void> {
  const response = await handleRequest(await toWebRequest(req), await getDemoRepo())
  res.status(response.status)
  response.headers.forEach((value, key) => {
    res.setHeader(key, value)
  })
  res.send(Buffer.from(await response.arrayBuffer()))
}
