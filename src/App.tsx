import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useSession } from './lib/session'
import { ShellSkeleton } from './components/Shell'
import { Launcher } from './pages/Launcher'

const Diary = lazy(() => import('./Diary').then((mod) => ({ default: mod.Diary })))

export function App() {
  const session = useSession()
  const signedIn = Boolean(session.profile && session.uid)
  const waiting = !session.profileMissing && (session.loading || Boolean(session.user && !session.profile))
  return (
    <Routes>
      <Route path="/" element={signedIn ? <Navigate to="/today" replace /> : waiting ? <ShellSkeleton /> : <Launcher />} />
      <Route path="*" element={
        <Suspense fallback={<ShellSkeleton />}>
          <Diary />
        </Suspense>
      } />
    </Routes>
  )
}
