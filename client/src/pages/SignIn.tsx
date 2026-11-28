import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../auth'
import { Icon } from '../components/Icons'
import { useTitle } from '../components/ui'
import type { Role } from '../../../shared/types'

const ROLES: { id: Role; title: string; detail: string }[] = [
  { id: 'parent', title: 'Parent / guardian', detail: 'Attendance, homework, notes, and meetings for your children.' },
  { id: 'student', title: 'Student', detail: 'Your day, homework, and private questions to your teacher.' },
  { id: 'teacher', title: 'Teacher', detail: 'Assigned classes, attendance, homework, and progress notes.' },
  { id: 'principal', title: 'Principal', detail: 'School overview, meetings, and announcements.' },
  { id: 'admin', title: 'Admin / IT', detail: 'Demo accounts, class assignments, and guardian links.' },
]

export function SignIn() {
  useTitle('Sign in')
  const session = useSession()
  const navigate = useNavigate()
  const [role, setRole] = useState<Role>('parent')
  const profiles = useMemo(() => session.profiles.filter((profile) => profile.role === role), [session.profiles, role])

  return (
    <div className="sign-in">
      <section className="sign-hero">
        <div className="brand">
          <span className="brand-mark">
            <Icon name="school" size={18} />
          </span>
          <div>
            <strong>Oakridge Academy</strong>
            <span>Student diary</span>
          </div>
        </div>
        <div>
          <p className="kicker">Demo mode · simulated access</p>
          <h1>Sign in to Student Diary</h1>
          <p className="lede">
            Choose a fictional profile. The server still checks that profile on every request. Passwords, SSO, email, and SMS are not connected.
          </p>
        </div>
        <div className="scope-list">
          <article className="card">
            <h3>Parents & guardians</h3>
            <p className="muted">See what your linked children need today, plus attendance and private homework threads.</p>
          </article>
          <article className="card">
            <h3>Teachers</h3>
            <p className="muted">Post homework with an image up to 1 MB, take attendance, and reply to student questions.</p>
          </article>
          <article className="card">
            <h3>Leadership & IT</h3>
            <p className="muted">Principals see school progress. Admins manage demo accounts and links, not academic records.</p>
          </article>
        </div>
      </section>
      <section className="sign-panel">
        <div>
          <h2>Select academic role</h2>
          <p className="muted">This only filters the demo profiles below. It does not grant access by itself.</p>
        </div>
        <div className="role-grid" role="group" aria-label="Academic role">
          {ROLES.map((item) => (
            <button key={item.id} type="button" className="role-card" aria-pressed={role === item.id} onClick={() => setRole(item.id)}>
              <strong>{item.title}</strong>
              <span className="muted">{item.detail}</span>
            </button>
          ))}
        </div>
        <div className="stack">
          <h2>Demo profiles</h2>
          {profiles.length === 0 ? <p className="muted">Loading profiles…</p> : null}
          {profiles.map((profile) => (
            <button
              key={profile.id}
              type="button"
              className="profile-card"
              disabled={profile.status !== 'active'}
              onClick={() => {
                session.signIn(profile.id)
                navigate('/dashboard')
              }}
            >
              <span className="avatar" aria-hidden="true">
                {profile.initials}
              </span>
              <span>
                <strong>{profile.displayName}</strong>
                <span className="muted">{profile.subtitle}</span>
              </span>
            </button>
          ))}
        </div>
        {session.me ? (
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
            Continue as {session.me.user.displayName}
          </button>
        ) : null}
      </section>
    </div>
  )
}
