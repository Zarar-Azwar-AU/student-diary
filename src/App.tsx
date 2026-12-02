import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useSession } from './lib/session'
import { Launcher } from './pages/Launcher'

const Diary = lazy(() => import('./Diary').then((mod) => ({ default: mod.Diary })))

export function App() {
  const session = useSession()
  const signedIn = Boolean(session.user && session.profile)
  return (
    <Routes>
      <Route path="/" element={signedIn ? <Navigate to="/today" replace /> : <Launcher />} />
      <Route path="*" element={
        <Suspense fallback={<div className="grid min-h-screen place-items-center text-[var(--muted)]">Opening the diary…</div>}>
          <Diary />
        </Suspense>
      } />
    </Routes>
  )
}
