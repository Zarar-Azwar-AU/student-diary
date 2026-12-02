import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShellSkeleton } from '../components/Shell'
import { Avatar } from '../components/ui'
import { useSession } from '../lib/session'
import { DEMO_PASSWORD, PERSONAS } from '../lib/types'

export function Launcher() {
  const session = useSession()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  async function signIn(nextEmail: string, nextPassword: string) {
    void import('../pages/Today')
    setBusy(true)
    try {
      await session.signInEmail(nextEmail, nextPassword)
      navigate('/today')
    } catch {
      setBusy(false)
    }
  }

  if (session.user && !session.profile && !session.profileMissing) return <ShellSkeleton />

  if (session.profileMissing && session.user && !session.profile) {
    return (
      <main className="grid min-h-screen place-items-center bg-[var(--bg)] px-6 text-[var(--text)]">
        <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
          <h1 className="text-2xl font-bold text-[var(--navy)]">No diary profile</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">This login is valid, but it is not linked to a Student Diary profile, so there is nothing to open.</p>
          <button type="button" className="mt-4 min-h-11 rounded-[10px] bg-[var(--fill)] px-4 font-semibold text-[var(--on-fill)]" onClick={() => void session.signOutUser()}>Use a different account</button>
        </div>
      </main>
    )
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(22rem,0.95fr)]">
      <section className="flex flex-col justify-between px-6 py-10 text-white sm:px-10" style={{ background: 'var(--hero)' }}>
        <p className="text-sm font-semibold tracking-wide text-blue-100">Oakridge Academy · Lahore</p>
        <div>
          <h1 className="max-w-xl text-4xl font-bold tracking-tight sm:text-5xl">The school diary parents actually read.</h1>
          <p className="mt-4 max-w-lg text-lg text-blue-100">Today’s homework, attendance, and teacher notes in one place. Nothing here sends email, SMS, or WhatsApp.</p>
        </div>
        <p className="text-sm text-blue-100">Shared sample school. Switch persona after you sign in.</p>
      </section>
      <section className="flex items-center bg-[var(--bg)] px-6 py-10 text-[var(--text)]">
        <div className="mx-auto w-full max-w-md">
          <h2 className="text-3xl font-bold text-[var(--navy)]">Sign in</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Use your Oakridge diary email and password.</p>
          <form className="mt-6 grid gap-3" onSubmit={(event) => { event.preventDefault(); void signIn(email, password) }}>
            <label className="grid gap-1 text-sm font-semibold" htmlFor="email">
              Email
              <input id="email" className="min-h-11 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3 font-normal text-[var(--text)]" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label className="grid gap-1 text-sm font-semibold" htmlFor="password">
              Password
              <input id="password" className="min-h-11 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3 font-normal text-[var(--text)]" type="password" autoComplete="current-password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
            {session.error ? <p className="rounded-xl bg-[var(--danger-bg)] px-3 py-2 text-sm font-medium text-[var(--danger)]" role="alert">{session.error}</p> : null}
            <button type="submit" className="min-h-11 rounded-[10px] bg-[var(--fill)] font-semibold text-[var(--on-fill)] disabled:opacity-60" disabled={busy || !email || password.length < 6}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </form>
          <div className="mt-8">
            <p className="text-sm font-semibold text-[var(--navy)]">Demo accounts</p>
            <p className="mt-1 text-sm text-[var(--muted)]">Password for every sample person: {DEMO_PASSWORD}</p>
            <div className="mt-3 grid gap-2">
              {PERSONAS.map((persona) => (
                <button
                  key={persona.email}
                  type="button"
                  disabled={busy}
                  className="flex min-h-14 items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 text-left text-[var(--text)] disabled:opacity-60"
                  onClick={() => { setEmail(persona.email); setPassword(persona.password); void signIn(persona.email, persona.password) }}
                >
                  <Avatar name={persona.displayName} />
                  <span>
                    <strong className="block text-[var(--navy)]">{persona.displayName}</strong>
                    <span className="text-sm capitalize text-[var(--muted)]">{persona.role} · {persona.blurb}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
