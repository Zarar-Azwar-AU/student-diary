import { Navigate, Route, Routes } from 'react-router-dom'
import { useSession } from './auth'
import { Shell } from './components/Shell'
import { AdminPage } from './pages/AdminPage'
import { AnnouncementsPage } from './pages/AnnouncementsPage'
import { AttendancePage } from './pages/AttendancePage'
import { Dashboard } from './pages/Dashboard'
import { HomeworkDetail, HomeworkList } from './pages/HomeworkPages'
import { MeetingsPage } from './pages/MeetingsPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { ProfilePage } from './pages/ProfilePage'
import { ProgressDetail, ProgressList } from './pages/ProgressPages'
import { SignIn } from './pages/SignIn'
import { EmptyState } from './components/ui'

export function App() {
  const session = useSession()
  return (
    <Routes>
      <Route path="/sign-in" element={session.status === 'ready' && session.me ? <Navigate to="/dashboard" replace /> : <SignIn />} />
      <Route element={<Shell />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/homework" element={<HomeworkList />} />
        <Route path="/homework/:id" element={<HomeworkDetail />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/progress" element={<ProgressList />} />
        <Route path="/progress/:id" element={<ProgressDetail />} />
        <Route path="/meetings" element={<MeetingsPage />} />
        <Route path="/announcements" element={<AnnouncementsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<EmptyState title="Page not found" body="Use the navigation to return to your diary." />} />
      </Route>
    </Routes>
  )
}
