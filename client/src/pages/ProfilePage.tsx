import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useSession } from '../auth'
import { Button, Card, ConfirmDialog, Field, useTitle } from '../components/ui'
import type { TimeStyle } from '../../../shared/types'

export function ProfilePage() {
  useTitle('Profile')
  const session = useSession()
  const navigate = useNavigate()
  const [timeStyle, setTimeStyle] = useState<TimeStyle>(session.me?.user.preferences?.timeStyle ?? 'medium')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  if (!session.me) return null
  const user = session.me.user
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">Demo account</p>
          <h1>{user.displayName}</h1>
          <p className="lede">{user.role} · {user.email}</p>
        </div>
      </header>
      <div className="split">
        <Card>
          <h2>Preferences</h2>
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault()
              void api('/api/me/preferences', { method: 'PATCH', body: { timeStyle } }).then(() => {
                session.toast('Time format saved.')
                return session.refresh()
              })
            }}
          >
            <Field label="Time format" hint="Dates and times use your browser locale. School-day attendance dates stay on the UTC calendar.">
              <select value={timeStyle} onChange={(event) => setTimeStyle(event.target.value as TimeStyle)}>
                <option value="short">Short</option>
                <option value="medium">Medium</option>
                <option value="long">Long</option>
              </select>
            </Field>
            <Button type="submit">Save preferences</Button>
          </form>
        </Card>
        <Card>
          <h2>Reset demo data</h2>
          <p>This restores the fictional Oakridge roster and clears changes made during the demo. It does not send email or SMS.</p>
          <div className="actions">
            <Button variant="danger" onClick={() => setConfirm(true)}>Reset demo data</Button>
            <Button
              variant="secondary"
              onClick={() => {
                session.signOut()
                navigate('/sign-in')
              }}
            >
              Sign out
            </Button>
          </div>
        </Card>
      </div>
      {confirm ? (
        <ConfirmDialog
          title="Reset all demo data?"
          body="Homework you posted, attendance you saved, and new accounts will be replaced by the seed roster. No external message is sent."
          confirmLabel="Reset demo data"
          danger
          busy={busy}
          onConfirm={() => {
            setBusy(true)
            void api('/api/demo/reset', { method: 'POST', body: {} })
              .then(() => {
                session.toast('Demo data was reset.')
                setConfirm(false)
                return session.refresh()
              })
              .finally(() => setBusy(false))
          }}
          onClose={() => setConfirm(false)}
        />
      ) : null}
    </div>
  )
}
