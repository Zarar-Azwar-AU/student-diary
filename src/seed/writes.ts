import type { Bundle } from './bundle'

export interface WriteOp {
  path: string
  data: Record<string, unknown>
  asUid?: string
}

export function bundleWrites(bundle: Bundle): WriteOp[] {
  const ops: WriteOp[] = []
  const push = (path: string, data: object, asUid?: string) => {
    const copy = { ...data } as Record<string, unknown>
    delete copy.importBatch
    const writer = asUid ?? (typeof copy.fromUid === 'string' ? copy.fromUid : undefined)
    delete copy.fromUid
    ops.push({ path, data: copy, asUid: writer })
  }
  push('schools/oakridge', bundle.school)
  for (const [id, data] of Object.entries(bundle.users)) push(`users/${id}`, data)
  for (const [id, data] of Object.entries(bundle.classes)) push(`classes/${id}`, data)
  for (const [id, data] of Object.entries(bundle.students)) push(`students/${id}`, data)
  for (const [id, data] of Object.entries(bundle.attendance)) push(`attendance/${id}`, data, data.recordedBy)
  for (const [id, data] of Object.entries(bundle.marks)) push(`marks/${id}`, data, data.recordedBy)
  for (const [id, data] of Object.entries(bundle.homework)) push(`homework/${id}`, data, data.teacherId)
  bundle.submissions.forEach((row) => push(`homework/${row.homeworkId}/submissions/${row.studentId}`, {
    state: row.state, completedAt: row.completedAt, flagReason: row.flagReason,
  }, bundle.homework[row.homeworkId]?.teacherId))
  bundle.messages.forEach((row, index) => push(`homework/${row.homeworkId}/threads/${row.studentId}/messages/msg_${index}`, {
    authorId: row.authorId, body: row.body, createdAt: row.createdAt,
  }, row.authorId))
  for (const [id, data] of Object.entries(bundle.notes)) push(`notes/${id}`, data, data.teacherId)
  for (const [id, data] of Object.entries(bundle.kudos)) push(`kudos/${id}`, data, data.teacherId)
  for (const [id, data] of Object.entries(bundle.announcements)) push(`announcements/${id}`, data, data.authorId)
  for (const row of bundle.reads) push(`announcements/${row.announcementId}/reads/${row.uid}`, {
    readAt: row.readAt, signedAt: row.signedAt, signature: row.signature, studentId: row.studentId,
  })
  for (const [id, data] of Object.entries(bundle.meetings)) push(`meetings/${id}`, data, data.scheduledBy)
  for (const [id, data] of Object.entries(bundle.notifications)) push(`notifications/${id}`, data, data.fromUid)
  for (const [id, data] of Object.entries(bundle.audit)) push(`auditLogs/${id}`, data)
  for (const [id, data] of Object.entries(bundle.familyBrief)) push(`familyBrief/${id}`, data)
  for (const [id, data] of Object.entries(bundle.diaryCards)) push(`diaryCards/${id}`, data)
  push('schoolSummary/oakridge', bundle.schoolSummary)
  for (const [id, data] of Object.entries(bundle.classSummaries)) push(`classSummary/${id}`, data)
  return ops
}
