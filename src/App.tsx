import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Shell } from './components/Shell'
import { useSession } from './lib/session'
import { SchoolProvider } from './lib/school'
import { Launcher } from './pages/Launcher'
import { Attendance } from './pages/Attendance'
import { HomeworkDetail, HomeworkList } from './pages/Homework'
import { AdminPage, Circulars, ImportWizard, Meetings, Notes, NotificationsPage } from './pages/More'
import { Today } from './pages/Today'
import type { ReactNode } from 'react'
import type { Role } from './lib/types'

const KNOWN = ['/today', '/attendance', '/homework', '/notes', '/circulars', '/meetings', '/notifications', '/timeline', '/admin', '/import']

function Guard() {
  const session = useSession()
  const location = useLocation()
  const known = KNOWN.some((path) => location.pathname === path || location.pathname.startsWith('/homework/'))
  if (!known) return <NotFound />
  if (session.loading) return <div className="grid min-h-screen place-items-center">Loading…</div>
  if (!session.user || !session.profile) return <Navigate to="/" replace />
  return <SchoolProvider><Shell /></SchoolProvider>
}

function RoleGate({ allow, children }: { allow: Role[]; children: ReactNode }) {
  const session = useSession()
  if (!session.profile || !allow.includes(session.profile.role)) return <Navigate to="/today" replace />
  return children
}

function NotFound() {
  return (
    <div className="grid min-h-[50vh] place-items-center px-6 text-center">
      <div>
        <h1 className="text-3xl font-bold text-[var(--navy)]">That page is not in the diary</h1>
        <p className="mt-2 text-[var(--muted)]">Check the address, or go back to today.</p>
        <a href="/today" className="mt-4 inline-block rounded-[10px] bg-[var(--primary)] px-4 py-2 font-semibold text-white no-underline">Back to today</a>
      </div>
    </div>
  )
}

export function App() {
  const session = useSession()
  return (
    <Routes>
      <Route path="/" element={session.user && session.profile ? <Navigate to="/today" replace /> : <Launcher />} />
      <Route element={<Guard />}>
        <Route path="/today" element={<Today />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/homework" element={<HomeworkList />} />
        <Route path="/homework/:id" element={<HomeworkDetail />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/circulars" element={<Circulars />} />
        <Route path="/meetings" element={<Meetings />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/timeline" element={<Today />} />
        <Route path="/admin" element={<RoleGate allow={['admin']}><AdminPage /></RoleGate>} />
        <Route path="/import" element={<RoleGate allow={['admin']}><ImportWizard /></RoleGate>} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
