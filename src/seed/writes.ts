import type { Bundle } from './bundle'

export interface WriteOp {
  path: string
  data: Record<string, unknown>
}

export function bundleWrites(bundle: Bundle): WriteOp[] {
  const ops: WriteOp[] = [{ path: `schools/oakridge`, data: { ...bundle.school } }]
  const push = (path: string, data: object) => ops.push({ path, data: { ...data } })
  for (const [id, data] of Object.entries(bundle.users)) push(`users/${id}`, data)
  for (const [id, data] of Object.entries(bundle.classes)) push(`classes/${id}`, data)
  for (const [id, data] of Object.entries(bundle.students)) push(`students/${id}`, data)
  for (const [id, data] of Object.entries(bundle.attendance)) push(`attendance/${id}`, data)
  for (const [id, data] of Object.entries(bundle.marks)) push(`marks/${id}`, data)
  for (const [id, data] of Object.entries(bundle.homework)) push(`homework/${id}`, data)
  bundle.submissions.forEach((row) => push(`homework/${row.homeworkId}/submissions/${row.studentId}`, {
    state: row.state, completedAt: row.completedAt, flagReason: row.flagReason, importBatch: true,
  }))
  bundle.messages.forEach((row, index) => push(`homework/${row.homeworkId}/threads/${row.studentId}/messages/msg_${index}`, {
    authorId: row.authorId, body: row.body, createdAt: row.createdAt, importBatch: true,
  }))
  for (const [id, data] of Object.entries(bundle.notes)) push(`notes/${id}`, data)
  for (const [id, data] of Object.entries(bundle.kudos)) push(`kudos/${id}`, data)
  for (const [id, data] of Object.entries(bundle.announcements)) push(`announcements/${id}`, data)
  for (const row of bundle.reads) push(`announcements/${row.announcementId}/reads/${row.uid}`, {
    readAt: row.readAt, signedAt: row.signedAt, signature: row.signature, studentId: row.studentId,
  })
  for (const [id, data] of Object.entries(bundle.meetings)) push(`meetings/${id}`, data)
  for (const [id, data] of Object.entries(bundle.notifications)) push(`notifications/${id}`, data)
  for (const [id, data] of Object.entries(bundle.audit)) push(`auditLogs/${id}`, data)
  return ops
}
