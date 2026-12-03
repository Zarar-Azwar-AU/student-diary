import { describe, expect, it } from 'vitest'
import { beginScreenRead, fetchDiaryRest, restCoolingDown, type RestStorage } from '../src/lib/restGate'
import { briefFields, writeError } from '../src/lib/write'

function memory(): RestStorage {
  const bag = new Map<string, string>()
  return {
    getItem: (key) => bag.get(key) ?? null,
    setItem: (key, value) => { bag.set(key, value) },
  }
}

describe('REST 429', () => {
  it('renders from the SDK without waiting on a retry', async () => {
    const storage = memory()
    let fetches = 0
    const order: string[] = []
    let painted = ''
    const started = performance.now()
    const done = beginScreenRead({
      storage,
      startSdk: () => {
        order.push('sdk')
        painted = 'sdk'
      },
      startRest: async () => {
        order.push('rest')
        const result = await fetchDiaryRest('https://firestore.example/documents/users/1', 'token', async () => {
          fetches += 1
          return new Response(null, { status: 429 })
        }, storage)
        if (!result.ok) throw new Error(`rest ${result.status}`)
      },
    })
    expect(order[0]).toBe('sdk')
    expect(painted).toBe('sdk')
    await done
    expect(fetches).toBe(1)
    expect(performance.now() - started).toBeLessThan(100)
    expect(restCoolingDown(Date.now(), storage)).toBe(true)
    let again = 0
    const skipped = await fetchDiaryRest('https://firestore.example/documents/users/1', 'token', async () => {
      again += 1
      return new Response('{}', { status: 200 })
    }, storage)
    expect(again).toBe(0)
    expect(skipped.skipped).toBe(true)
  })

  it('does not put an empty guardian list on a family brief', () => {
    const base = { studentId: 'stu_saad', todayStatus: 'present' }
    expect(briefFields([], base)).toEqual(base)
    expect(briefFields(undefined, base)).toEqual(base)
    expect(briefFields(['parent_ayesha'], base)).toEqual({ ...base, parentUids: ['parent_ayesha'] })
  })

  it('names a stalled write as the daily limit', () => {
    expect(writeError(Object.assign(new Error('timed out'), { code: 'resource-exhausted' }))).toBe('Daily write limit reached, try later')
    expect(writeError({ code: 'resource-exhausted', message: 'Quota exceeded.' })).toBe('Daily write limit reached, try later')
  })
})
