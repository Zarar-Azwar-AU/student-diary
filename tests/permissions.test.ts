import { beforeEach, describe, expect, it } from 'vitest'
import { handleRequest } from '../worker/src/app'
import { createMemoryRepo } from '../worker/src/db/memory'
import type { Repo } from '../worker/src/db/repo'
import { applySeed } from '../worker/src/seed/apply'
import { IDS } from '../worker/src/seed/ids'
import { buildSeedPlan } from '../worker/src/seed/plan'
import { planToSql } from '../worker/src/seed/sql'

const fixedNow = new Date('2026-11-28T15:00:00.000Z')

async function call(
  repo: Repo,
  userId: string | null,
  method: string,
  path: string,
  body?: unknown,
): Promise<{ status: number; json: { data?: Record<string, unknown>; error?: { code: string; message: string } } }> {
  const headers = new Headers({ accept: 'application/json' })
  if (userId) headers.set('x-demo-user-id', userId)
  if (body !== undefined) headers.set('content-type', 'application/json')
  const response = await handleRequest(
    new Request(`http://diary.local${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
    repo,
  )
  return { status: response.status, json: (await response.json()) as { data?: Record<string, unknown>; error?: { code: string; message: string } } }
}

describe('demo permissions', () => {
  let repo: Repo

  beforeEach(async () => {
    repo = createMemoryRepo()
    await applySeed(repo, fixedNow)
  })

  it('stops a student from reading another student’s progress note', async () => {
    const denied = await call(repo, IDS.leo, 'GET', `/api/progress/${IDS.noteMaya}`)
    expect(denied.status).toBe(403)

    const own = await call(repo, IDS.leo, 'GET', `/api/progress/${IDS.noteLeo}`)
    expect(own.status).toBe(200)
    expect((own.json.data?.note as { studentId: string }).studentId).toBe(IDS.leo)

    const list = await call(repo, IDS.leo, 'GET', `/api/progress?studentId=${IDS.aarav}`)
    expect(list.status).toBe(403)

    const thread = await call(repo, IDS.leo, 'GET', `/api/homework/${IDS.hwFractions}?studentId=${IDS.aarav}`)
    expect(thread.status).toBe(403)
  })

  it('lets a parent see linked children and hides everyone else', async () => {
    const leo = await call(repo, IDS.sarah, 'GET', `/api/progress?studentId=${IDS.leo}`)
    expect(leo.status).toBe(200)
    const notes = leo.json.data?.items as { id: string }[]
    expect(notes.some((note) => note.id === IDS.noteLeo)).toBe(true)
    expect(notes.some((note) => note.id === IDS.noteAarav)).toBe(false)

    const maya = await call(repo, IDS.sarah, 'GET', `/api/attendance?studentId=${IDS.maya}`)
    expect(maya.status).toBe(200)
    expect(maya.json.data?.mode).toBe('history')

    const other = await call(repo, IDS.sarah, 'GET', `/api/progress?studentId=${IDS.aarav}`)
    expect(other.status).toBe(403)

    const unlinkedWrite = await call(repo, IDS.sarah, 'POST', '/api/attendance', {
      classId: IDS.class5b,
      date: '2026-11-28',
      records: [{ studentId: IDS.leo, status: 'absent' }],
    })
    expect(unlinkedWrite.status).toBe(403)
  })

  it('stops an admin from editing attendance or progress notes', async () => {
    const attendance = await call(repo, IDS.admin, 'POST', '/api/attendance', {
      classId: IDS.class5b,
      date: '2026-11-28',
      records: [{ studentId: IDS.leo, status: 'absent' }],
    })
    expect(attendance.status).toBe(403)

    const note = await call(repo, IDS.admin, 'PATCH', `/api/progress/${IDS.noteLeo}`, {
      body: 'Admin should not be able to rewrite this note.',
    })
    expect(note.status).toBe(403)

    const read = await call(repo, IDS.admin, 'GET', `/api/progress/${IDS.noteLeo}`)
    expect(read.status).toBe(403)
  })

  it('limits a teacher to assigned classes', async () => {
    const otherClass = await call(repo, IDS.claire, 'GET', `/api/attendance?classId=${IDS.class6b}`)
    expect(otherClass.status).toBe(403)

    const otherNote = await call(repo, IDS.claire, 'GET', `/api/progress/${IDS.noteOwen}`)
    expect(otherNote.status).toBe(403)

    const post = await call(repo, IDS.claire, 'POST', '/api/homework', {
      classId: IDS.class6b,
      subject: 'English',
      title: 'Should not post',
      instructions: 'This class is not assigned to Claire Henderson.',
      dueAt: '2026-12-01T15:00:00.000Z',
    })
    expect(post.status).toBe(403)

    const own = await call(repo, IDS.claire, 'GET', `/api/attendance?classId=${IDS.class5b}&date=2026-11-28`)
    expect(own.status).toBe(200)
    const students = own.json.data?.students as { studentId: string; status: string | null }[]
    expect(students.some((student) => student.studentId === IDS.marcus && student.status === null)).toBe(true)
    expect(students.some((student) => student.studentId === IDS.owen)).toBe(false)

    const jenkins = await call(repo, IDS.jenkins, 'GET', `/api/attendance?classId=${IDS.class6b}&date=2026-11-28`)
    expect(jenkins.status).toBe(200)
  })

  it('rejects an inactive demo profile and a missing profile', async () => {
    const pending = await call(repo, IDS.jordan, 'GET', '/api/me')
    expect(pending.status).toBe(403)
    const missing = await call(repo, null, 'GET', '/api/dashboard')
    expect(missing.status).toBe(401)
  })

  it('writes seed SQL that includes the demo accounts', () => {
    const sql = planToSql(buildSeedPlan(fixedNow))
    expect(sql).toContain('INSERT INTO users')
    expect(sql).toContain(IDS.leo)
    expect(sql).toContain(IDS.claire)
    expect(sql).toContain(IDS.sarah)
    expect(sql).toContain('INSERT INTO attendance')
    expect(sql).toContain('INSERT INTO progress_notes')
    expect(sql).toContain('Oakridge Academy')
  })
})
