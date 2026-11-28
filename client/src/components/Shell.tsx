import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useSession } from '../auth'
import type { Notice } from '../types'
import { Icon, type IconName } from './Icons'
import { Avatar, LoadingBlock } from './ui'

interface NavItem {
  to: string
  label: string
  icon: IconName
  mobile?: boolean
}

const NAV: Record<string, NavItem[]> = {
  teacher: [
    { to: '/dashboard', label: 'Dashboard', icon: 'grid', mobile: true },
    { to: '/homework', label: 'Homework', icon: 'book', mobile: true },
    { to: '/attendance', label: 'Attendance', icon: 'check', mobile: true },
    { to: '/progress', label: 'Progress', icon: 'trend' },
    { to: '/meetings', label: 'Meetings', icon: 'event', mobile: true },
    { to: '/announcements', label: 'Announcements', icon: 'megaphone' },
    { to: '/notifications', label: 'Notifications', icon: 'bell' },
    { to: '/profile', label: 'Profile', icon: 'user' },
  ],
  student: [
    { to: '/dashboard', label: 'My day', icon: 'grid', mobile: true },
    { to: '/homework', label: 'Homework', icon: 'book', mobile: true },
    { to: '/attendance', label: 'Attendance', icon: 'check', mobile: true },
    { to: '/progress', label: 'Notes', icon: 'trend' },
    { to: '/announcements', label: 'Announcements', icon: 'megaphone' },
    { to: '/notifications', label: 'Alerts', icon: 'bell', mobile: true },
    { to: '/profile', label: 'Profile', icon: 'user' },
  ],
  parent: [
    { to: '/dashboard', label: 'Diary', icon: 'grid', mobile: true },
    { to: '/homework', label: 'Homework', icon: 'book', mobile: true },
    { to: '/attendance', label: 'Attendance', icon: 'check' },
    { to: '/progress', label: 'Notes', icon: 'trend' },
    { to: '/meetings', label: 'Meetings', icon: 'event', mobile: true },
    { to: '/announcements', label: 'Announcements', icon: 'megaphone' },
    { to: '/notifications', label: 'Alerts', icon: 'bell', mobile: true },
    { to: '/profile', label: 'Profile', icon: 'user' },
  ],
  principal: [
    { to: '/dashboard', label: 'Overview', icon: 'grid', mobile: true },
    { to: '/attendance', label: 'Attendance', icon: 'check' },
    { to: '/progress', label: 'Progress', icon: 'trend' },
    { to: '/meetings', label: 'Meetings', icon: 'event', mobile: true },
    { to: '/announcements', label: 'Announcements', icon: 'megaphone', mobile: true },
    { to: '/notifications', label: 'Alerts', icon: 'bell', mobile: true },
    { to: '/profile', label: 'Profile', icon: 'user' },
  ],
  admin: [
    { to: '/dashboard', label: 'Overview', icon: 'grid', mobile: true },
    { to: '/admin', label: 'People & classes', icon: 'users', mobile: true },
    { to: '/announcements', label: 'Announcements', icon: 'megaphone', mobile: true },
    { to: '/notifications', label: 'Alerts', icon: 'bell', mobile: true },
    { to: '/profile', label: 'Profile', icon: 'user' },
  ],
}

export function Shell() {
  const session = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [openNotices, setOpenNotices] = useState(false)
  const [more, setMore] = useState(false)
  const [notices, setNotices] = useState<Notice[]>([])
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (session.status === 'anonymous') navigate('/sign-in', { replace: true })
  }, [session.status, navigate])

  useEffect(() => {
    if (session.status !== 'ready' || !session.me) return
    let cancel = false
    api<{ items: Notice[]; unread: number }>('/api/notifications')
      .then((result) => {
        if (cancel) return
        setNotices(result.items.slice(0, 6))
        setUnread(result.unread)
      })
      .catch(() => {
        if (!cancel) setUnread(session.me?.unread ?? 0)
      })
    return () => {
      cancel = true
    }
  }, [session.status, session.me, location.pathname])

  if (session.status === 'loading') {
    return (
      <main className="content">
        <LoadingBlock label="Loading your diary" />
      </main>
    )
  }
  if (!session.me) return null
  const role = session.me.user.role
  const items = NAV[role] ?? NAV.student
  const mobile = [...items.filter((item) => item.mobile).slice(0, 4), { to: '#more', label: 'More', icon: 'menu' as const, mobile: true }]
  const school = session.me.school?.schoolName ?? 'Oakridge Academy'

  async function openNotice(notice: Notice) {
    if (!notice.readAt) {
      await api(`/api/notifications/${notice.id}/read`, { method: 'POST', body: {} })
      setUnread((count) => Math.max(0, count - 1))
      setNotices((current) => current.map((item) => (item.id === notice.id ? { ...item, readAt: new Date().toISOString() } : item)))
    }
    setOpenNotices(false)
    if (notice.href) navigate(notice.href)
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Icon name="school" size={18} />
          </span>
          <div>
            <strong>Student Diary</strong>
            <span>{school}</span>
          </div>
        </div>
        <p className="nav-group">{role} navigation</p>
        <nav aria-label="Primary">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} className="nav-link">
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span>Demo mode · v1</span>
          <NavLink to="/profile" aria-label="Profile and preferences">
            <Icon name="settings" />
          </NavLink>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="crumbs">
            <Icon name="school" size={18} />
            <strong>{school}</strong>
            <span>Academic portal</span>
            <span className="live-pill">
              <i /> Live academic session
            </span>
          </div>
          <div className="top-actions">
            <label className="demo-switch">
              Demo mode
              <select
                aria-label="Demo mode, switch simulated user"
                value={session.me.user.id}
                onChange={(event) => {
                  session.signIn(event.target.value)
                  navigate('/dashboard')
                }}
              >
                {session.profiles.map((profile) => (
                  <option key={profile.id} value={profile.id} disabled={profile.status !== 'active'}>
                    {profile.displayName} · {profile.role}
                    {profile.status !== 'active' ? ' (pending)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <div className="bell-wrap">
              <button type="button" className="icon-btn" aria-label={`Notifications, ${unread} unread`} aria-expanded={openNotices} onClick={() => setOpenNotices((open) => !open)}>
                <Icon name="bell" />
                {unread > 0 ? <span className="dot">{unread > 9 ? '9+' : unread}</span> : null}
              </button>
              {openNotices ? (
                <div className="drawer" role="region" aria-label="Recent notifications">
                  <div className="between">
                    <strong>Notifications</strong>
                    <button type="button" className="btn btn-ghost" onClick={() => navigate('/notifications')}>
                      View all
                    </button>
                  </div>
                  {notices.length === 0 ? <p className="muted">You are caught up.</p> : null}
                  {notices.map((notice) => (
                    <button key={notice.id} type="button" className={`notice ${notice.readAt ? '' : 'unread'}`} onClick={() => void openNotice(notice)}>
                      <strong>{notice.title}</strong>
                      <span className="meta">{notice.deliveryLabel}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <button type="button" className="icon-btn menu-btn" aria-label="Open menu" onClick={() => setMore(true)}>
              <Icon name="menu" />
            </button>
            <div className="user-chip">
              <Avatar initials={session.me.user.initials} />
              <div>
                <strong>{session.me.user.displayName}</strong>
                <small>{role}</small>
              </div>
            </div>
          </div>
        </header>
        <a className="sr-only" href="#main">Skip to content</a>
        <main className="content" id="main">
          {session.error ? <p className="error-banner" role="alert">{session.error}</p> : null}
          <Outlet />
        </main>
      </div>
      <nav className="bottom-nav" aria-label="Mobile">
        {mobile.map((item) =>
          item.to === '#more' ? (
            <button key="more" type="button" onClick={() => setMore(true)}>
              <Icon name="menu" />
              More
            </button>
          ) : (
            <NavLink key={item.to} to={item.to}>
              <Icon name={item.icon} />
              {item.label}
            </NavLink>
          ),
        )}
      </nav>
      {more ? (
        <div className="modal-back" role="presentation" onMouseDown={() => setMore(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="More navigation" onMouseDown={(event) => event.stopPropagation()}>
            <header className="modal-head">
              <h2>More</h2>
              <button type="button" className="icon-btn" aria-label="Close menu" onClick={() => setMore(false)}>
                ×
              </button>
            </header>
            <p className="nav-group">Demo mode</p>
            {session.profiles.filter((profile) => profile.status === 'active').map((profile) => (
              <button
                key={profile.id}
                type="button"
                className="nav-link"
                aria-current={profile.id === session.me?.user.id ? 'page' : undefined}
                onClick={() => {
                  session.signIn(profile.id)
                  setMore(false)
                  navigate('/dashboard')
                }}
              >
                <span>{profile.displayName}</span>
                <span className="meta">{profile.role}</span>
              </button>
            ))}
            {items.map((item) => (
              <NavLink key={item.to} to={item.to} className="nav-link" onClick={() => setMore(false)}>
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      ) : null}
      <div className="toasts" aria-live="polite">
        {session.toasts.map((item) => (
          <button key={item.id} type="button" className={`toast ${item.tone === 'danger' ? 'danger' : ''}`} onClick={() => session.dismissToast(item.id)}>
            {item.message}
          </button>
        ))}
      </div>
    </div>
  )
}
