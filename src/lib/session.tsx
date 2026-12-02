import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { auth } from './firebaseAuth'
import { subscribePrime, waitForPrime } from './prime'
import { clearDiaryCache, readCachedProfile, writeCachedProfile } from './snapshot'
import { PERSONAS, type UserProfile } from './types'

interface SessionValue {
  user: User | null
  profile: UserProfile | null
  uid: string | null
  loading: boolean
  profileMissing: boolean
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
  const [profileMissing, setProfileMissing] = useState(false)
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
    setProfileMissing(false)
    setLoading(false)
  }), [])

  useEffect(() => {
    const email = sessionStorage.getItem('diary-switch')
    if (!email) return
    const persona = PERSONAS.find((item) => item.email === email)
    if (!persona) {
      sessionStorage.removeItem('diary-switch')
      return
    }
    const unsub = onAuthStateChanged(auth, (next) => {
      if (next) return
      sessionStorage.removeItem('diary-switch')
      unsub()
      void signInWithEmailAndPassword(auth, persona.email, persona.password)
    })
    return () => unsub()
  }, [])

  useEffect(() => {
    let unsubProfile = () => {}
    let closed = false
    const unsub = onAuthStateChanged(auth, (next) => {
      unsubProfile()
      setUser(next)
      if (!next) {
        setProfile(null)
        setCachedUid(null)
        setProfileMissing(false)
        setLoading(false)
        return
      }
      performance.mark('diary:auth')
      const known = readCachedProfile()
      if (known?.uid === next.uid) {
        setProfile(known.profile)
        setCachedUid(next.uid)
        setProfileMissing(false)
        setLoading(false)
      } else {
        setProfileMissing(false)
        setLoading(true)
      }
      const uid = next.uid
      void waitForPrime().then((result) => {
        if (closed) return
        if (result === 'missing') {
          setProfile(null)
          setProfileMissing(true)
          setLoading(false)
          return
        }
        if (result === 'ready') {
          setLoading(false)
          return
        }
        void Promise.all([firebaseReady, import('firebase/firestore')]).then(([{ db }, { doc, onSnapshot }]) => {
          if (closed) return
          unsubProfile()
          unsubProfile = onSnapshot(doc(db, 'users', uid), (snap) => {
            performance.mark('diary:profile')
            if (snap.metadata.fromCache && !snap.exists()) return
            if (!snap.exists()) {
              setProfile(null)
              setProfileMissing(true)
              setLoading(false)
              return
            }
            const nextProfile = snap.data() as UserProfile
            setProfile(nextProfile)
            writeCachedProfile(uid, nextProfile)
            setCachedUid(uid)
            setProfileMissing(false)
            setLoading(false)
          }, () => setLoading(false))
        })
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
    profileMissing,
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
      const { recycleFirestore } = await import('./firebase')
      await recycleFirestore()
    },
  }), [user, profile, cachedUid, loading, profileMissing, error, theme])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const value = useContext(SessionContext)
  if (!value) throw new Error('Session missing')
  return value
}
