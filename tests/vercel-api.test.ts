import { beforeAll, describe, expect, it } from 'vitest'
import { handleNode, type NodeApiResponse } from '../server/node-api'
import { IDS } from '../worker/src/seed/ids'

function call(
  method: string,
  path: string,
  userId?: string,
  body?: unknown,
  query?: Record<string, string | string[]>,
) {
  const headers: Record<string, string> = { host: 'diary.test', accept: 'application/json' }
  if (userId) headers['x-demo-user-id'] = userId
  if (body !== undefined) headers['content-type'] = 'application/json'
  let status = 0
  const responseHeaders: Record<string, string> = {}
  let payload = ''
  const res: NodeApiResponse = {
    status(code) {
      status = code
      return this
    },
    setHeader(name, value) {
      responseHeaders[name] = Array.isArray(value) ? value.join(', ') : value
    },
    send(chunk) {
      payload = Buffer.isBuffer(chunk) ? chunk.toString('utf8') : chunk
    },
  }
  return handleNode({ method, url: path, headers, body, query }, res).then(() => ({
    status,
    json: JSON.parse(payload) as { data?: Record<string, unknown>; error?: { code: string } },
  }))
}

describe('vercel demo api', () => {
  beforeAll(async () => {
    const health = await call('GET', '/api/health')
    expect(health.status).toBe(200)
  })

  it('rebuilds a nested API path from the Vercel catch-all query', async () => {
    const profiles = await call('GET', '/demo/profiles', undefined, undefined, { path: ['demo', 'profiles'] })
    expect(profiles.status).toBe(200)
    const list = (profiles.json.data?.profiles as { id: string }[]) ?? []
    expect(list.some((profile) => profile.id === IDS.claire)).toBe(true)
  })

  it('serves health and demo profiles without a user', async () => {
    const health = await call('GET', '/api/health')
    expect(health.json.data?.ok).toBe(true)

    const profiles = await call('GET', '/api/demo/profiles')
    expect(profiles.status).toBe(200)
    const list = (profiles.json.data?.profiles as { id: string }[]) ?? []
    expect(list.some((profile) => profile.id === IDS.claire)).toBe(true)
  })

  it('keeps a teacher attendance write for the next request', async () => {
    const saved = await call('POST', '/api/attendance', IDS.claire, {
      classId: IDS.class5b,
      date: '2026-11-28',
      records: [{ studentId: IDS.marcus, status: 'late', note: 'Arrived after the bell' }],
    })
    expect(saved.status).toBe(200)

    const roster = await call('GET', '/api/attendance?classId=class_5b&date=2026-11-28', IDS.claire)
    expect(roster.status).toBe(200)
    const students = roster.json.data?.students as { studentId: string; status: string; note: string }[]
    const marcus = students.find((student) => student.studentId === IDS.marcus)
    expect(marcus?.status).toBe('late')
    expect(marcus?.note).toBe('Arrived after the bell')
  })

  it('still refuses a parent write', async () => {
    const denied = await call('POST', '/api/attendance', IDS.sarah, {
      classId: IDS.class5b,
      date: '2026-11-28',
      records: [{ studentId: IDS.leo, status: 'absent' }],
    })
    expect(denied.status).toBe(403)
  })
})
