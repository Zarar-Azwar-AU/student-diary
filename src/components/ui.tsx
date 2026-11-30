import { createContext, useContext, useEffect, useId, useState, type ReactNode } from 'react'

const ToastContext = createContext<(message: string) => void>(() => {})
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<{ id: number; message: string }[]>([])
  const push = (message: string) => {
    const id = Date.now() + Math.random()
    setToasts((current) => [...current, { id, message }])
    window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), 4200)
  }
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="fixed right-4 top-20 z-50 flex w-[min(360px,calc(100%-2rem))] flex-col gap-2" aria-live="polite">
        {toasts.map((toast) => (
          <button key={toast.id} type="button" className="rounded-2xl border border-white/15 px-4 py-3 text-left text-sm font-medium shadow-lg" style={{ background: 'var(--toast-bg)', color: 'var(--toast-fg)' }} onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}>
            {toast.message}
          </button>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
export function useToast() { return useContext(ToastContext) }

export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(value); return }
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 800)
      setShown(Math.round(value * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <span className="tabular-nums">{shown}</span>
}

export function Avatar({ name, color, size = 40 }: { name: string; color?: string; size?: number }) {
  const initials = name.split(' ').slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase()
  return <span className="grid shrink-0 place-items-center rounded-full text-xs font-bold text-white" style={{ width: size, height: size, background: color ?? '#2563EB' }} aria-hidden>{initials}</span>
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'ok' | 'warn' | 'danger' | 'neutral' | 'info' }) {
  const styles = {
    ok: 'bg-[var(--success-bg)] text-[var(--success)]',
    warn: 'bg-[var(--warning-bg)] text-[var(--warning)]',
    danger: 'bg-[var(--danger-bg)] text-[var(--danger)]',
    neutral: 'bg-[var(--neutral-bg)] text-[var(--neutral)]',
    info: 'bg-[var(--primary-soft)] text-[var(--primary)]',
  }
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold capitalize ${styles[tone]}`}>{children}</span>
}

export function statusTone(status: string | null | undefined): 'ok' | 'warn' | 'danger' | 'neutral' | 'info' {
  if (!status) return 'neutral'
  if (['present', 'complete', 'accepted', 'active'].includes(status)) return 'ok'
  if (['late', 'pending', 'flagged'].includes(status)) return 'warn'
  if (['absent', 'declined', 'overdue', 'urgent'].includes(status)) return 'danger'
  return 'info'
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] ${className}`}>{children}</section>
}

export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-6">
      <svg viewBox="0 0 80 48" className="mb-3 h-12 w-20 text-[var(--primary)]" aria-hidden>
        <rect x="4" y="8" width="72" height="32" rx="8" fill="currentColor" opacity="0.12" />
        <path d="M16 28c6-10 12-10 18 0s12 10 18 0" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
      <h2 className="text-lg font-semibold text-[var(--navy)]">{title}</h2>
      <p className="mt-1 text-sm text-[var(--muted)]">{body}</p>
    </div>
  )
}

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const id = useId()
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-slate-950/50 p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby={id} className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 id={id} className="text-xl font-semibold text-[var(--navy)]">{title}</h2>
          <button type="button" className="grid h-10 w-10 place-items-center rounded-xl border border-[var(--border)]" onClick={onClose} aria-label="Close">×</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Ring({ present, late, absent, excused }: { present: number; late: number; absent: number; excused: number }) {
  const total = Math.max(1, present + late + absent + excused)
  const parts = [
    { value: present, color: '#15803D' },
    { value: late, color: '#B45309' },
    { value: absent, color: '#B91C1C' },
    { value: excused, color: '#64748B' },
  ]
  let cursor = 0
  const radius = 42
  const circ = 2 * Math.PI * radius
  return (
    <svg viewBox="0 0 120 120" className="h-36 w-36" role="img" aria-label={`${present} present, ${late} late, ${absent} absent, ${excused} excused`}>
      <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--surface-2)" strokeWidth="12" />
      {parts.map((part) => {
        const length = (part.value / total) * circ
        const dash = `${length} ${circ - length}`
        const el = <circle key={part.color} cx="60" cy="60" r={radius} fill="none" stroke={part.color} strokeWidth="12" strokeDasharray={dash} strokeDashoffset={-cursor} transform="rotate(-90 60 60)" />
        cursor += length
        return el
      })}
      <text x="60" y="64" textAnchor="middle" className="fill-[var(--navy)] text-lg font-bold">{Math.round((present / total) * 100)}%</text>
    </svg>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="flex flex-col gap-1 text-sm font-medium"><span>{label}</span>{children}</label>
}

export const inputClass = 'min-h-11 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3'
