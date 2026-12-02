import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export function TrendChart({ data }: { data: { day: string; v: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
        <YAxis domain={[60, 100]} tick={{ fontSize: 12, fill: 'var(--muted)' }} unit="%" width={40} />
        <Line type="monotone" dataKey="v" name="Present" stroke="#2563EB" strokeWidth={3} dot={false} />
        <Tooltip />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function Sparkline({ data }: { data: { day: string; v: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}><Line dataKey="v" stroke="#fff" strokeWidth={2} dot={false} /></LineChart>
    </ResponsiveContainer>
  )
}
