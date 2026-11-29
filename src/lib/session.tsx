import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { auth, db } from './firebase'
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

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => (localStorage.getItem('diary-theme') === 'dark' ? 'dark' : 'light'))

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('diary-theme', theme)
  }, [theme])

  useEffect(() => {
    let unsubProfile = () => {}
    const unsub = onAuthStateChanged(auth, (next) => {
      unsubProfile()
      setUser(next)
      if (!next) {
        setProfile(null)
        setLoading(false)
        return
      }
      setLoading(true)
      unsubProfile = onSnapshot(doc(db, 'users', next.uid), (snap) => {
        setProfile(snap.exists() ? (snap.data() as UserProfile) : null)
        setLoading(false)
      }, () => {
        setProfile(null)
        setLoading(false)
      })
    })
    return () => {
      unsub()
      unsubProfile()
    }
  }, [])

  const value = useMemo<SessionValue>(() => ({
    user,
    profile,
    uid: user?.uid ?? null,
    loading,
    error,
    theme,
    setTheme: setThemeState,
    signInEmail: async (email, password) => {
      setError('')
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password)
      } catch {
        setError('That demo login was rejected. Start the emulators and run npm run seed, then try again.')
        throw new Error('sign-in failed')
      }
    },
    signOutUser: () => signOut(auth),
  }), [user, profile, loading, error, theme])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const value = useContext(SessionContext)
  if (!value) throw new Error('Session missing')
  return value
}
