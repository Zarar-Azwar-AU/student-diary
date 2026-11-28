import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, ApiError, setDemoUserId } from './api'
import type { ChildCard, DemoProfile, MeResponse } from './types'

interface Toast {
  id: number
  message: string
  tone: 'ok' | 'danger'
}

interface SessionValue {
  me: MeResponse | null
  profiles: DemoProfile[]
  status: 'loading' | 'ready' | 'anonymous'
  error: string
  childId: string
  setChildId: (id: string) => void
  child: ChildCard | null
  signIn: (id: string) => void
  signOut: () => void
  refresh: () => Promise<void>
  toast: (message: string, tone?: 'ok' | 'danger') => void
  toasts: Toast[]
  dismissToast: (id: number) => void
}

const SessionContext = createContext<SessionValue | null>(null)
const CHILD_KEY = 'student-diary-child'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<MeResponse | null>(null)
  const [profiles, setProfiles] = useState<DemoProfile[]>([])
  const [status, setStatus] = useState<SessionValue['status']>('loading')
  const [error, setError] = useState('')
  const [childId, setChildIdState] = useState(() => sessionStorage.getItem(CHILD_KEY) ?? '')
  const [toasts, setToasts] = useState<Toast[]>([])
  const [generation, setGeneration] = useState(0)

  const toast = useCallback((message: string, tone: 'ok' | 'danger' = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts((current) => [...current, { id, message, tone }])
    window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), 4500)
  }, [])

  const refresh = useCallback(async () => {
    const next = await api<MeResponse>('/api/me')
    setMe(next)
    setStatus('ready')
    setError('')
  }, [])

  useEffect(() => {
    let cancel = false
    api<{ profiles: DemoProfile[] }>('/api/demo/profiles')
      .then((result) => {
        if (!cancel) setProfiles(result.profiles)
      })
      .catch(() => {
        if (!cancel) setProfiles([])
      })
    return () => {
      cancel = true
    }
  }, [generation])

  useEffect(() => {
    const url = new URL(window.location.href)
    const demo = url.searchParams.get('demo')
    if (!demo) return
    url.searchParams.delete('demo')
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
    if (demo !== localStorage.getItem('student-diary-demo-user')) {
      setDemoUserId(demo)
      setStatus('loading')
      setMe(null)
      setGeneration((value) => value + 1)
    }
  }, [])

  useEffect(() => {
    let cancel = false
    const saved = localStorage.getItem('student-diary-demo-user')
    if (!saved) {
      setMe(null)
      setStatus('anonymous')
      return
    }
    setStatus('loading')
    api<MeResponse>('/api/me')
      .then((result) => {
        if (cancel) return
        setMe(result)
        setStatus('ready')
        setError('')
      })
      .catch((reason: unknown) => {
        if (cancel) return
        if (reason instanceof ApiError && (reason.status === 401 || reason.status === 403)) {
          setDemoUserId(null)
          setMe(null)
          setStatus('anonymous')
          return
        }
        setStatus('ready')
        setError(reason instanceof Error ? reason.message : 'The diary could not be loaded.')
      })
    return () => {
      cancel = true
    }
  }, [generation])

  const setChildId = useCallback((id: string) => {
    sessionStorage.setItem(CHILD_KEY, id)
    setChildIdState(id)
  }, [])

  useEffect(() => {
    if (!me || me.user.role !== 'parent') return
    if (me.children.some((child) => child.id === childId)) return
    const first = me.children[0]?.id
    if (first) setChildId(first)
  }, [me, childId, setChildId])

  const signIn = useCallback((id: string) => {
    setDemoUserId(id)
    setStatus('loading')
    setMe(null)
    setGeneration((value) => value + 1)
  }, [])

  const signOut = useCallback(() => {
    setDemoUserId(null)
    setMe(null)
    setStatus('anonymous')
  }, [])

  const child = me?.children.find((item) => item.id === childId) ?? me?.children[0] ?? null

  const value = useMemo<SessionValue>(
    () => ({
      me,
      profiles,
      status,
      error,
      childId: child?.id ?? '',
      setChildId,
      child,
      signIn,
      signOut,
      refresh,
      toast,
      toasts,
      dismissToast: (id: number) => setToasts((current) => current.filter((item) => item.id !== id)),
    }),
    [me, profiles, status, error, child, setChildId, signIn, signOut, refresh, toast, toasts],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext)
  if (!value) throw new Error('Session missing')
  return value
}
