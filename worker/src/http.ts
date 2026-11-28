import { ZodError } from 'zod'

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message)
  }
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'content-type, x-demo-user-id',
      'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    },
  })
}

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return json({ error: { code: error.code, message: error.message, details: error.details } }, error.status)
  }
  if (error instanceof ZodError) {
    return json(
      {
        error: {
          code: 'validation',
          message: 'Some fields need attention.',
          details: error.flatten(),
        },
      },
      400,
    )
  }
  console.error(error)
  return json({ error: { code: 'internal', message: 'Something went wrong on the server.' } }, 500)
}

export async function readJson(request: Request): Promise<unknown> {
  const text = await request.text()
  if (text.length > 2_500_000) {
    throw new HttpError(413, 'payload_too_large', 'That upload is too large. Images must be 1 MB or smaller.')
  }
  if (!text) return {}
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new HttpError(400, 'validation', 'Request body must be JSON.')
  }
}

export function todayUtc(now = new Date()): string {
  return now.toISOString().slice(0, 10)
}

export function foldIncludes(haystack: string, needle: string): boolean {
  const query = needle.trim().toLowerCase()
  if (!query) return true
  return haystack.toLowerCase().includes(query)
}
