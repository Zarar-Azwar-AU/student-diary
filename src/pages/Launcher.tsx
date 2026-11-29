import { motion } from 'framer-motion'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../lib/session'
import { PERSONAS } from '../lib/types'
import { Avatar } from '../components/ui'

export function Launcher() {
  const session = useSession()
  const navigate = useNavigate()
  const [busy, setBusy] = useState('')
  return (
    <div className="min-h-screen" style={{ background: 'var(--hero)' }}>
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-5 py-10 text-white">
        <p className="mb-3 inline-flex w-fit rounded-full bg-amber-300 px-3 py-1 text-sm font-bold text-amber-950">Demo mode – simulated access, shared sample data</p>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">The school diary parents actually read.</h1>
        <p className="mt-4 max-w-2xl text-lg text-blue-100">One calm timeline per child. Today’s homework, attendance, and teacher notes on top. Built for a 3-minute look at Oakridge Academy, Lahore. Password for every persona: <strong>OakridgeDemo!26</strong></p>
        {session.error ? <p className="mt-4 rounded-xl bg-red-500/20 p-3" role="alert">{session.error}</p> : null}
        <div className="mt-8 grid gap-4 md:grid-cols-5">
          {PERSONAS.map((persona, index) => (
            <motion.button
              key={persona.uid}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ y: -4 }}
              disabled={busy === persona.uid}
              className="rounded-3xl bg-white/95 p-4 text-left text-[var(--text)] shadow-[var(--glow)] disabled:opacity-60"
              onClick={() => {
                setBusy(persona.uid)
                void session.signInEmail(persona.email, persona.password).then(() => navigate('/today')).catch(() => setBusy(''))
              }}
            >
              <Avatar name={persona.displayName} />
              <strong className="mt-3 block text-[var(--navy)]">{persona.displayName}</strong>
              <span className="text-sm capitalize text-[var(--primary)]">{persona.role}</span>
              <span className="mt-2 block text-sm text-[var(--muted)]">{persona.blurb}</span>
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  )
}
