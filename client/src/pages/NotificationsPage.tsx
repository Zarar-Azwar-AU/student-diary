import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useSession } from '../auth'
import { formatWhen } from '../format'
import type { Notice } from '../types'
import { useApi } from '../useApi'
import { Button, Card, EmptyState, ErrorState, LoadingBlock, useTitle } from '../components/ui'

export function NotificationsPage() {
  useTitle('Notifications')
  const session = useSession()
  const navigate = useNavigate()
  const query = useApi<{ items: Notice[]; unread: number; deliveryLabel: string }>('/api/notifications')

  async function mark(notice: Notice) {
    if (!notice.readAt) await api(`/api/notifications/${notice.id}/read`, { method: 'POST', body: {} })
    if (notice.href) navigate(notice.href)
    else query.reload()
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">{query.data?.unread ?? 0} unread</p>
          <h1>Notifications</h1>
          <p className="lede">{query.data?.deliveryLabel ?? 'In-app only. No email or SMS was sent.'}</p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            void api('/api/notifications/read-all', { method: 'POST', body: {} }).then(() => {
              session.toast('All notifications marked read.')
              query.reload()
            })
          }}
        >
          Mark all read
        </Button>
      </header>
      {query.loading ? <LoadingBlock label="Loading notifications" /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      {query.data && query.data.items.length === 0 ? <EmptyState title="No notifications" body="Attendance, homework, and meeting updates will show up here." /> : null}
      {query.data?.items.map((notice) => (
        <Card key={notice.id}>
          <button type="button" className="notice" onClick={() => void mark(notice)}>
            <div className="between">
              <strong>{notice.title}</strong>
              {!notice.readAt ? <span className="badge badge-info">Unread</span> : <span className="badge badge-neutral">Read</span>}
            </div>
            <p>{notice.body}</p>
            <p className="meta">{formatWhen(notice.createdAt, session.me?.user.preferences?.timeStyle)} · {notice.deliveryLabel}</p>
          </button>
        </Card>
      ))}
    </div>
  )
}
