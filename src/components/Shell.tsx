import { Bell, BookOpen, CalendarDays, ClipboardCheck, LayoutDashboard, Megaphone, Menu, Moon, Search, Sun, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { markRead } from '../lib/actions'
import { useSchool } from '../lib/school'
import { useSession } from '../lib/session'
import { PERSONAS, SIMULATED } from '../lib/types'
import { Avatar } from './ui'

function prefetchRoute(path: string) {
  const loaders: Record<string, () => Promise<unknown>> = {
    '/today': () => import('../pages/Today'),
    '/attendance': () => import('../pages/Attendance'),
    '/homework': () => import('../pages/Homework'),
    '/notes': () => import('../pages/More'),
    '/circulars': () => import('../pages/More'),
    '/meetings': () => import('../pages/More'),
    '/notifications': () => import('../pages/More'),
    '/admin': () => import('../pages/More'),
    '/import': () => import('../pages/ImportWizard'),
  }
  void loaders[path]?.()
}

const NAV = {
  principal: [
    ['/today', 'Overview', LayoutDashboard],
    ['/attendance', 'Attendance', ClipboardCheck],
    ['/homework', 'Homework', BookOpen],
    ['/notes', 'Notes', Megaphone],
    ['/meetings', 'Meetings', CalendarDays],
    ['/circulars', 'Circulars', Megaphone],
    ['/notifications', 'Inbox', Bell],
  ],
  admin: [
    ['/today', 'Overview', LayoutDashboard],
    ['/admin', 'People', Users],
    ['/import', 'Import', ClipboardCheck],
    ['/notifications', 'Inbox', Bell],
  ],
  teacher: [
    ['/today', 'Today', LayoutDashboard],
    ['/attendance', 'Attendance', ClipboardCheck],
    ['/homework', 'Homework', BookOpen],
    ['/notes', 'Notes', Megaphone],
    ['/circulars', 'Circulars', Megaphone],
    ['/meetings', 'Meetings', CalendarDays],
    ['/notifications', 'Inbox', Bell],
  ],
  student: [
    ['/today', 'My Day', LayoutDashboard],
    ['/homework', 'Homework', BookOpen],
    ['/notes', 'Notes', Megaphone],
    ['/circulars', 'Circulars', Megaphone],
    ['/notifications', 'Inbox', Bell],
  ],
  parent: [
    ['/today', 'Timeline', LayoutDashboard],
    ['/homework', 'Homework', BookOpen],
    ['/meetings', 'Meetings', CalendarDays],
    ['/circulars', 'Circulars', Megaphone],
    ['/notifications', 'Inbox', Bell],
  ],
} as const

function QuietUpdate({ on }: { on: boolean }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!on) {
      setVisible(false)
      return
    }
    const timer = window.setTimeout(() => setVisible(true), 900)
    return () => window.clearTimeout(timer)
  }, [on])
  if (!visible) return null
  return <p className="px-4 pt-2 text-[11px] font-medium text-[var(--muted)] opacity-60">Updating…</p>
}

export function ShellSkeleton() {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[256px_minmax(0,1fr)]" data-testid="diary-shell">
      <aside className="hidden border-r border-[var(--border)] bg-[var(--surface)] p-4 md:block">
        <div className="mb-6 h-10 w-40 animate-pulse rounded-xl bg-[var(--surface-2)]" />
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((item) => <div key={item} className="h-11 animate-pulse rounded-[10px] bg-[var(--surface-2)]" />)}
        </div>
      </aside>
      <div className="space-y-4 p-4">
        <div className="h-11 w-48 animate-pulse rounded-full bg-[var(--surface-2)]" />
        <div className="h-28 animate-pulse rounded-3xl bg-[var(--surface-2)]" />
        <div className="h-40 animate-pulse rounded-2xl bg-[var(--surface-2)]" />
      </div>
    </div>
  )
}

export function Shell() {
  const session = useSession()
  const school = useSchool()
  const navigate = useNavigate()
  const [openBell, setOpenBell] = useState(false)
  const [palette, setPalette] = useState(false)
  const [more, setMore] = useState(false)
  const [query, setQuery] = useState('')
  const role = session.profile?.role ?? 'student'
  const items = NAV[role]
  const unread = school.notifications.filter((item) => !item.readAt && item.priority !== 'fyi')

  useEffect(() => {
    if (palette) school.ensureStudents()
  }, [palette, school.ensureStudents])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPalette(false)
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPalette((open) => !open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const links = items.map(([to, label]) => ({ id: to, to, label: String(label) }))
    const people = school.students.map((student) => ({
      id: student.userId ?? student.id,
      to: `/notes?student=${student.id}`,
      label: `${student.fullName} · ${school.classes.find((room) => room.id === student.classId)?.code ?? student.classId}`,
    }))
    const seen = new Set<string>()
    return [...links, ...people].filter((item) => {
      if (seen.has(item.id)) return false
      seen.add(item.id)
      return !q || item.label.toLowerCase().includes(q)
    }).slice(0, 8)
  }, [query, items, school.students, school.classes])

  if (!session.profile) return <ShellSkeleton />

  return (
    <div className="min-h-screen md:grid md:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-[var(--border)] bg-[var(--surface)] p-4 md:flex">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--fill)] text-white">SD</span>
          <div>
            <strong className="block text-[var(--navy)]">Student Diary</strong>
            <span className="text-xs text-[var(--muted)]">Oakridge Academy</span>
          </div>
        </div>
        <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{role}</p>
        <nav className="flex flex-col gap-1" aria-label="Primary">
          {items.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} onMouseEnter={() => prefetchRoute(to)} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-sm font-semibold no-underline ${isActive ? 'bg-[var(--fill)] text-white' : 'text-[var(--text)] hover:bg-[var(--surface-2)]'}`}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <button type="button" className="mt-auto flex min-h-11 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold" onClick={() => void session.signOutUser().then(() => navigate('/'))}>Sign out</button>
        <button type="button" className="flex min-h-11 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold" onClick={() => session.setTheme(session.theme === 'dark' ? 'light' : 'dark')}>
          {session.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />} {session.theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex min-w-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)]/90 px-3 py-3 backdrop-blur md:gap-3 md:px-4">
          <button type="button" className="hidden min-h-11 items-center gap-2 rounded-full border border-[var(--border)] px-3 text-sm text-[var(--muted)] md:flex" onClick={() => setPalette(true)}>
            <Search size={16} /> Search or jump <kbd className="rounded bg-[var(--surface-2)] px-1.5">Ctrl K</kbd>
          </button>
          <p className="text-sm font-semibold text-[var(--navy)] md:hidden">Oakridge</p>
          <div className="flex min-w-0 items-center gap-1.5 md:gap-2">
            <label className="sr-only" htmlFor="persona">Demo persona</label>
            <select id="persona" className="min-h-11 w-[30vw] max-w-[8.5rem] shrink rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-2 text-sm md:w-auto md:max-w-[180px]" value={session.profile.email} aria-label="Demo mode, switch persona" onChange={(event) => {
              const persona = PERSONAS.find((item) => item.email === event.target.value)
              if (!persona) return
              sessionStorage.setItem('diary-switch', persona.email)
              void session.signOutUser()
            }}>
              {PERSONAS.map((persona) => <option key={persona.uid} value={persona.email}>{persona.displayName}</option>)}
            </select>
            <button type="button" className="relative grid h-11 w-11 place-items-center rounded-xl border border-[var(--border)]" aria-label={`Notifications, ${unread.length} need attention`} onClick={() => setOpenBell((open) => !open)}>
              <Bell size={18} />
              {unread.length > 0 ? <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--danger-fill)] px-1 text-[10px] text-white">{unread.length}</span> : null}
            </button>
            <button type="button" className="grid h-11 w-11 place-items-center rounded-xl border border-[var(--border)] md:hidden" aria-label="Toggle color theme" onClick={() => session.setTheme(session.theme === 'dark' ? 'light' : 'dark')}>
              {session.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button type="button" className="min-h-11 rounded-[10px] border border-[var(--border)] px-2 text-xs font-semibold md:hidden" onClick={() => void session.signOutUser().then(() => navigate('/'))}>Sign out</button>
            <Avatar name={session.profile.displayName} color={session.profile.color} />
          </div>
        </header>
        <QuietUpdate on={school.refreshing} />
        <div className="px-4 py-2 text-sm font-semibold leading-5" style={{ background: 'var(--banner-bg)', color: 'var(--banner-fg)' }}>
          <span className="md:hidden">Demo mode · shared sample data. In-app only.</span>
          <span className="hidden md:inline">Demo mode – simulated access, shared sample data. {SIMULATED}</span>
        </div>
        {openBell ? (
          <div className="fixed right-4 top-20 z-30 w-[min(380px,calc(100%-2rem))] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-xl">
            <div className="mb-2 flex items-center justify-between">
              <strong>Priority inbox</strong>
              <button type="button" className="text-sm text-[var(--primary)]" onClick={() => navigate('/notifications')}>View all</button>
            </div>
            {school.notifications.slice(0, 6).map((item) => (
              <button key={item.id} type="button" className="block w-full rounded-xl px-2 py-2 text-left hover:bg-[var(--surface-2)]" onClick={() => { if (!item.readAt) void markRead(item.id); setOpenBell(false); navigate(item.href) }}>
                <span className={`mr-2 text-xs font-bold uppercase ${item.priority === 'urgent' ? 'text-[var(--danger)]' : item.priority === 'action' ? 'text-[var(--warning)]' : 'text-[var(--muted)]'}`}>{item.priority}</span>
                <span className="font-semibold">{item.title}</span>
                <span className="mt-1 block text-xs text-[var(--muted)]">{item.deliveryLabel}</span>
              </button>
            ))}
          </div>
        ) : null}
        <main id="main" className="px-4 py-5 pb-28 md:px-8">
          {school.loading ? <p className="mb-3 text-sm text-[var(--muted)]">Loading today’s diary…</p> : null}
          {school.error ? <p className="rounded-xl bg-[var(--danger-bg)] p-3 text-[var(--danger)]" role="alert">{school.error}</p> : null}
          <Outlet />
        </main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-[var(--border)] bg-[var(--surface)] px-1 py-1 md:hidden" aria-label="Mobile">
        {items.slice(0, 3).map(([to, label, Icon]) => (
          <NavLink key={to} to={to} className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-1 text-sm font-semibold no-underline ${isActive ? 'text-[var(--primary)]' : 'text-[var(--muted)]'}`}>
            <Icon size={18} /> {label}
          </NavLink>
        ))}
        <button type="button" className="flex min-h-14 flex-col items-center justify-center gap-1 text-sm font-semibold text-[var(--muted)]" onClick={() => setMore(true)}>
          <Menu size={18} /> More
        </button>
      </nav>
      {more ? (
        <div className="fixed inset-0 z-40 flex items-end bg-slate-950/40 md:hidden" onMouseDown={() => setMore(false)}>
          <div className="w-full rounded-t-3xl bg-[var(--surface)] p-4 pb-8" onMouseDown={(event) => event.stopPropagation()}>
            <p className="mb-2 font-semibold">More</p>
            {items.slice(3).map(([to, label]) => (
              <NavLink key={to} to={to} className="flex min-h-11 items-center font-semibold no-underline" onClick={() => setMore(false)}>{label}</NavLink>
            ))}
            <button type="button" className="mt-2 min-h-11 font-semibold" onClick={() => void session.signOutUser().then(() => navigate('/'))}>Sign out</button>
          </div>
        </div>
      ) : null}
      {palette ? (
        <div className="fixed inset-0 z-40 grid place-items-start bg-slate-950/40 p-4 pt-24" onMouseDown={() => setPalette(false)}>
          <div className="mx-auto w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
            <input autoFocus className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-transparent px-3" placeholder="Jump to a page or student" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Command palette" />
            <div className="mt-2">
              {results.map((item) => (
                <button key={item.to + item.label} type="button" className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[var(--surface-2)]" onClick={() => { setPalette(false); navigate(item.to) }}>{item.label}</button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
