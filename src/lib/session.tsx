import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { auth } from './firebaseAuth'
import { subscribePrime } from './prime'
import { clearDiaryCache, readCachedProfile, writeCachedProfile } from './snapshot'
import type { UserProfile } from './types'

interface SessionValue {
  user: User | null
  profile: UserProfile | null
  uid: string | null
  loading: boolean
  error: string
  theme: 'light' | 'dark'
  setTheme: (theme: 'light' | 'dark') => void
  signInEmail: (email: string, password: string) => Promise<void>
  signOutUser: () => Promise<void>
}

const SessionContext = createContext<SessionValue | null>(null)
const firebaseReady = import('./firebase')

export function SessionProvider({ children }: { children: ReactNode }) {
  const cached = readCachedProfile()
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(cached?.profile ?? null)
  const [cachedUid, setCachedUid] = useState<string | null>(cached?.uid ?? null)
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState('')
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => (localStorage.getItem('diary-theme') === 'dark' ? 'dark' : 'light'))

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('diary-theme', theme)
  }, [theme])

  useEffect(() => subscribePrime((snap) => {
    if (!snap) return
    setProfile(snap.profile)
    setCachedUid(snap.uid)
    setLoading(false)
  }), [])

  useEffect(() => {
    let unsubProfile = () => {}
    let closed = false
    const unsub = onAuthStateChanged(auth, (next) => {
      unsubProfile()
      setUser(next)
      if (!next) {
        setProfile(null)
        setCachedUid(null)
        setLoading(false)
        return
      }
      performance.mark('diary:auth')
      const known = readCachedProfile()
      if (known?.uid === next.uid) {
        setProfile(known.profile)
        setCachedUid(next.uid)
        setLoading(false)
      }
      void Promise.all([firebaseReady, import('firebase/firestore')]).then(([{ db }, { doc, onSnapshot }]) => {
        if (closed) return
        unsubProfile()
        unsubProfile = onSnapshot(doc(db, 'users', next.uid), (snap) => {
          performance.mark('diary:profile')
          const nextProfile = snap.exists() ? (snap.data() as UserProfile) : null
          if (nextProfile) {
            setProfile(nextProfile)
            writeCachedProfile(next.uid, nextProfile)
            setCachedUid(next.uid)
          }
          setLoading(false)
        }, () => setLoading(false))
      })
    })
    return () => {
      closed = true
      unsub()
      unsubProfile()
    }
  }, [])

  const value = useMemo<SessionValue>(() => ({
    user,
    profile,
    uid: user?.uid ?? cachedUid,
    loading,
    error,
    theme,
    setTheme: setThemeState,
    signInEmail: async (email, password) => {
      setError('')
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password)
      } catch {
        setError('That email or password was not accepted.')
        throw new Error('sign-in failed')
      }
    },
    signOutUser: async () => {
      clearDiaryCache()
      setCachedUid(null)
      setProfile(null)
      await signOut(auth)
      try {
        const { recycleFirestore } = await import('./firebase')
        await recycleFirestore()
      } catch {
        window.location.replace('/')
      }
    },
  }), [user, profile, cachedUid, loading, error, theme])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const value = useContext(SessionContext)
  if (!value) throw new Error('Session missing')
  return value
}
