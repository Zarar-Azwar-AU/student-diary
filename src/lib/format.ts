export function dueChip(iso: string, now = new Date()) {
  const due = new Date(iso).getTime()
  const hours = Math.round((due - now.getTime()) / 36e5)
  if (hours < 0) return { text: 'Overdue', tone: 'danger' as const }
  if (hours < 24) return { text: `Due in ${Math.max(1, hours)}h`, tone: 'warn' as const }
  const days = Math.round(hours / 24)
  return { text: days === 1 ? 'Due tomorrow' : `Due in ${days}d`, tone: 'ok' as const }
}

export function when(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function dayLabel(ymd: string) {
  const [year, month, day] = ymd.split('-').map(Number)
  return new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)))
}

export function greeting(name: string) {
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  return `${hello}, ${name.split(' ')[0]}`
}

export const subjectColor: Record<string, string> = {
  Mathematics: '#2563EB',
  English: '#7C3AED',
  Science: '#0D9488',
  Urdu: '#DB2777',
  'Social Studies': '#EA580C',
  Islamiat: '#16A34A',
  Computer: '#0891B2',
}
