import { handleRequest } from './app'
import { createD1Repo } from './db/d1'
import type { Repo } from './db/repo'

export interface Env {
  DB: D1Database
  ASSETS: Fetcher
}

let seedPromise: Promise<void> | null = null

async function ensureSeeded(repo: Repo): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const settings = await repo.getSettings()
      if (!settings?.ready) await repo.reset()
    })().catch((error) => {
      seedPromise = null
      throw error
    })
  }
  await seedPromise
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) {
      try {
        const repo = createD1Repo(env.DB)
        if (request.method !== 'OPTIONS') await ensureSeeded(repo)
        return await handleRequest(request, repo)
      } catch (error) {
        console.error(error)
        return new Response(JSON.stringify({ error: { code: 'internal', message: 'The diary API could not start.' } }), {
          status: 500,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        })
      }
    }
    if (env.ASSETS) return env.ASSETS.fetch(request)
    return new Response('Not found', { status: 404 })
  },
}
