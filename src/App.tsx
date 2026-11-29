import { Navigate, Route, Routes } from 'react-router-dom'
import { Shell } from './components/Shell'
import { useSession } from './lib/session'
import { SchoolProvider } from './lib/school'
import { Launcher } from './pages/Launcher'
import { Attendance } from './pages/Attendance'
import { HomeworkDetail, HomeworkList } from './pages/Homework'
import { AdminPage, Circulars, ImportWizard, Meetings, Notes, NotificationsPage } from './pages/More'
import { Today } from './pages/Today'

function Guard() {
  const session = useSession()
  if (session.loading) return <div className="grid min-h-screen place-items-center">Loading…</div>
  if (!session.user || !session.profile) return <Navigate to="/" replace />
  return <SchoolProvider><Shell /></SchoolProvider>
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
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/import" element={<ImportWizard />} />
      </Route>
    </Routes>
  )
}
