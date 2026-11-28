import type { TimeStyle } from '../../shared/types'

export function formatWhen(iso: string, timeStyle: TimeStyle = 'medium'): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle }).format(date)
}

export function formatDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number)
  if (!year || !month || !date) return day
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, date)))
}

export function todayUtcDate(now = new Date()): string {
  return now.toISOString().slice(0, 10)
}

export function formatShortDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number)
  if (!year || !month || !date) return day
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, date)))
}

export function greeting(name: string, now = new Date()): string {
  const hour = now.getHours()
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  return `${hello}, ${name}`
}

export function dueLabel(iso: string): { text: string; tone: 'ok' | 'warn' | 'danger' } {
  const due = new Date(iso)
  const now = new Date()
  const startToday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const startDue = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate())
  const diff = Math.round((startDue - startToday) / 86_400_000)
  if (diff < 0) return { text: 'Overdue', tone: 'danger' }
  if (diff === 0) return { text: 'Due today', tone: 'warn' }
  if (diff === 1) return { text: 'Due tomorrow', tone: 'warn' }
  return { text: `Due ${formatWhen(iso, 'short')}`, tone: 'ok' }
}

export function toLocalInput(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 86_400_000)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function fromLocalInput(value: string): string {
  return new Date(value).toISOString()
}

export function percent(part: number, total: number): number {
  if (!total) return 0
  return Math.round((part / total) * 100)
}

export function downloadIcs(meeting: { title: string; startsAt: string; endsAt: string; location: string; agenda: string }): void {
  const stamp = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const text = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Oakridge Academy//Student Diary//EN',
    'BEGIN:VEVENT',
    `DTSTART:${stamp(meeting.startsAt)}`,
    `DTEND:${stamp(meeting.endsAt)}`,
    `SUMMARY:${meeting.title.replace(/\n/g, ' ')}`,
    `LOCATION:${meeting.location.replace(/\n/g, ' ')}`,
    `DESCRIPTION:${meeting.agenda.replace(/\n/g, ' ')} Diary invitation only. No email was sent.`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'oakridge-meeting.ics'
  link.click()
  URL.revokeObjectURL(url)
}
