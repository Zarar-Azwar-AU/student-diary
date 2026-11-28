import { SIMULATED_DELIVERY } from '../../shared/constants'
import type {
  Announcement,
  Attendance,
  Homework,
  HomeworkComment,
  HomeworkState,
  Meeting,
  ProgressNote,
  User,
} from '../../shared/types'
import {
  activeGuardianIds,
  activeLinks,
  assertCanReadStudent,
  assertCanWriteAttendance,
  assertStudent,
  canReadStudent,
  canReadThread,
  canSeeAnnouncement,
  classOf,
  loadScope,
  nameOf,
  studentsInClass,
  teaches,
  visibleClassIds,
  type Scope,
} from './authz'
import type { Repo } from './db/repo'
import { errorResponse, foldIncludes, HttpError, json, readJson, todayUtc } from './http'
import {
  acknowledgeSchema,
  announcementCreateSchema,
  assignmentSchema,
  attendanceSaveSchema,
  classPatchSchema,
  commentSchema,
  flagSchema,
  homeworkCreateSchema,
  homeworkPatchSchema,
  initialsFrom,
  linkCreateSchema,
  linkPatchSchema,
  meetingCreateSchema,
  meetingRespondSchema,
  parseOptionalImage,
  preferencesSchema,
  progressCreateSchema,
  progressPatchSchema,
  settingsPatchSchema,
  userCreateSchema,
  userPatchSchema,
} from './validate'

export interface Ctx {
  request: Request
  url: URL
  repo: Repo
  actor: User | null
  params: Record<string, string>
}

type Handler = (ctx: Ctx) => Promise<unknown>

interface Route {
  method: string
  path: string
  auth: boolean
  handler: Handler
}

function me(ctx: Ctx): User {
  if (!ctx.actor) throw new HttpError(401, 'unauthorized', 'Choose a demo profile.')
  return ctx.actor
}

function requireAdmin(user: User): void {
  if (user.role !== 'admin') throw new HttpError(403, 'forbidden', 'Only an admin can do that.')
}

async function pushNotice(
  repo: Repo,
  input: { userId: string; kind: string; title: string; body: string; href?: string | null },
): Promise<void> {
  await repo.insertNotification({
    id: crypto.randomUUID(),
    userId: input.userId,
    kind: input.kind,
    title: input.title,
    body: input.body,
    href: input.href ?? null,
    readAt: null,
    deliveryLabel: SIMULATED_DELIVERY,
    createdAt: new Date().toISOString(),
  })
}

async function recordAudit(
  repo: Repo,
  actorId: string,
  action: string,
  entityType: string,
  entityId: string,
  detail: unknown,
): Promise<void> {
  await repo.insertAudit({
    id: crypto.randomUUID(),
    actorId,
    action,
    entityType,
    entityId,
    detailJson: JSON.stringify(detail),
    createdAt: new Date().toISOString(),
  })
}

function publicUser(user: User) {
  return {
    id: user.id,
    displayName: user.displayName,
    role: user.role,
    status: user.status,
    initials: user.initials,
    classId: user.classId,
    studentNumber: user.studentNumber,
  }
}

function subtitle(user: User, scope: Scope): string {
  if (user.status === 'pending') return 'Pending activation'
  if (user.role === 'principal') return 'Principal & head of school'
  if (user.role === 'admin') return 'Systems & data administrator'
  if (user.role === 'teacher') {
    const names = scope.assignments
      .filter((row) => row.teacherId === user.id)
      .map((row) => classOf(scope, row.classId)?.name)
      .filter(Boolean)
    return names.length ? `Teacher · ${names.join(', ')}` : 'Teacher'
  }
  if (user.role === 'student') {
    const room = classOf(scope, user.classId)
    return `${room?.name ?? 'Student'}${user.studentNumber ? ` · ${user.studentNumber}` : ''}`
  }
  const children = activeLinks(scope, user.id)
    .map((link) => scope.users.find((person) => person.id === link.studentId)?.displayName)
    .filter(Boolean)
  return children.length ? `Parent of ${children.join(' & ')}` : 'Parent / guardian'
}

function openThreads(comments: HomeworkComment[], scope: Scope, homeworkId: string) {
  const groups = new Map<string, HomeworkComment[]>()
  for (const comment of comments) {
    if (comment.homeworkId !== homeworkId) continue
    const list = groups.get(comment.studentId) ?? []
    list.push(comment)
    groups.set(comment.studentId, list)
  }
  const open: { studentId: string; studentName: string; body: string; createdAt: string }[] = []
  for (const [studentId, list] of groups) {
    list.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    const last = list[list.length - 1]
    const author = scope.users.find((user) => user.id === last.authorId)
    if (author?.role === 'student') {
      open.push({
        studentId,
        studentName: author.displayName,
        body: last.body,
        createdAt: last.createdAt,
      })
    }
  }
  return open
}

function homeworkVisible(actor: User, homework: Homework, scope: Scope, studentId: string): boolean {
  if (homework.lifecycle === 'draft' && homework.teacherId !== actor.id) return false
  if (actor.role === 'admin') return false
  if (actor.role === 'principal') return homework.lifecycle !== 'draft'
  if (actor.role === 'teacher') return teaches(scope, actor.id, homework.classId)
  const student = scope.users.find((user) => user.id === studentId)
  if (!student || student.classId !== homework.classId) return false
  return homework.lifecycle !== 'draft' && canReadStudent(actor, student, scope)
}

function cardFor(
  homework: Homework,
  scope: Scope,
  statuses: { homeworkId: string; studentId: string; state: HomeworkState }[],
  comments: HomeworkComment[],
  studentId: string,
  actor: User,
) {
  const related = statuses.filter((row) => row.homeworkId === homework.id)
  const mine = studentId ? related.find((row) => row.studentId === studentId) ?? null : null
  const showAggregates = actor.role === 'teacher' || actor.role === 'principal'
  const room = classOf(scope, homework.classId)
  return {
    id: homework.id,
    classId: homework.classId,
    className: room?.name ?? 'Class',
    subject: homework.subject,
    title: homework.title,
    instructions: homework.instructions,
    dueAt: homework.dueAt,
    lifecycle: homework.lifecycle,
    teacherId: homework.teacherId,
    teacherName: nameOf(scope, homework.teacherId),
    hasImage: homework.hasImage,
    imageName: homework.imageName,
    imageBytes: homework.imageBytes,
    myState: mine?.state ?? null,
    completeCount: showAggregates ? related.filter((row) => row.state === 'complete').length : null,
    flaggedCount: showAggregates ? related.filter((row) => row.state === 'flagged').length : null,
    studentCount: showAggregates ? studentsInClass(scope, homework.classId).length : null,
    openQuestionCount: showAggregates ? openThreads(comments, scope, homework.id).length : null,
    threadCount: studentId ? comments.filter((row) => row.homeworkId === homework.id && row.studentId === studentId).length : 0,
  }
}

function focusStudentId(actor: User, scope: Scope, requested: string): string {
  if (actor.role === 'student') {
    if (requested && requested !== actor.id) {
      throw new HttpError(403, 'forbidden', 'You cannot view another student’s records.')
    }
    return actor.id
  }
  if (actor.role === 'parent') {
    const links = activeLinks(scope, actor.id)
    const id = requested || links[0]?.studentId || ''
    if (!id) throw new HttpError(404, 'not_found', 'No linked child is on this account yet.')
    assertCanReadStudent(actor, assertStudent(scope, id), scope)
    return id
  }
  return requested
}

async function health(): Promise<unknown> {
  return { ok: true, service: 'student-diary', simulatedDelivery: SIMULATED_DELIVERY }
}

async function profiles(ctx: Ctx): Promise<unknown> {
  const scope = await loadScope(ctx.repo)
  const settings = await ctx.repo.getSettings()
  return {
    schoolName: settings?.schoolName ?? 'Oakridge Academy',
    academicYear: settings?.academicYear ?? '',
    termLabel: settings?.termLabel ?? '',
    profiles: scope.users
      .filter((user) => user.listedInDemo)
      .map((user) => ({
        id: user.id,
        displayName: user.displayName,
        role: user.role,
        status: user.status,
        initials: user.initials,
        subtitle: subtitle(user, scope),
      })),
  }
}

async function resetDemo(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  await ctx.repo.reset()
  await recordAudit(ctx.repo, actor.id, 'demo.reset', 'school', 'school', {
    note: 'Demo data replaced from the seed plan. No external messages were sent.',
  })
  return {
    ok: true,
    message: 'Demo data was reset. No email or SMS was sent.',
    deliveryLabel: SIMULATED_DELIVERY,
  }
}

async function currentUser(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const scope = await loadScope(ctx.repo)
  const settings = await ctx.repo.getSettings()
  const notifications = await ctx.repo.listNotifications()
  const children =
    actor.role === 'parent'
      ? activeLinks(scope, actor.id).map((link) => {
          const student = assertStudent(scope, link.studentId)
          return {
            ...publicUser(student),
            className: classOf(scope, student.classId)?.name ?? '',
            relationship: link.relationship,
          }
        })
      : []
  const classIds = visibleClassIds(actor, scope)
  const classes = scope.classes
    .filter((room) => classIds === 'all' || classIds.includes(room.id))
    .map((room) => ({ id: room.id, name: room.name, room: room.room, gradeLabel: room.gradeLabel }))
  return {
    user: { ...publicUser(actor), email: actor.email, preferences: actor.preferences, listedInDemo: actor.listedInDemo },
    school: settings,
    children,
    classes,
    unread: notifications.filter((item) => item.userId === actor.id && !item.readAt).length,
    deliveryLabel: SIMULATED_DELIVERY,
  }
}

async function savePreferences(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const body = preferencesSchema.parse(await readJson(ctx.request))
  const next: User = {
    ...actor,
    preferences: { timeStyle: body.timeStyle },
    updatedAt: new Date().toISOString(),
  }
  await ctx.repo.updateUser(next)
  return { preferences: next.preferences }
}

async function dashboard(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const scope = await loadScope(ctx.repo)
  const settings = await ctx.repo.getSettings()
  const today = todayUtc()
  const school = settings
  if (actor.role === 'teacher') return teacherDashboard(ctx.repo, actor, scope, school, today)
  if (actor.role === 'student') return studentDashboard(ctx.repo, actor, scope, school, today)
  if (actor.role === 'parent') return parentDashboard(ctx, actor, scope, school, today)
  if (actor.role === 'principal') return principalDashboard(ctx.repo, actor, scope, school, today)
  return adminDashboard(ctx.repo, actor, scope, school)
}

async function teacherDashboard(
  repo: Repo,
  actor: User,
  scope: Scope,
  school: unknown,
  today: string,
): Promise<unknown> {
  const classIds = scope.assignments.filter((row) => row.teacherId === actor.id).map((row) => row.classId)
  const attendance = (await repo.listAttendance()).filter((row) => classIds.includes(row.classId) && row.date === today)
  const homework = await repo.listHomework()
  const statuses = await repo.listHomeworkStatuses()
  const comments = await repo.listComments()
  const notes = await repo.listNotes()
  const meetings = await repo.listMeetings()
  const classes = classIds.map((classId) => {
    const room = classOf(scope, classId)
    const students = studentsInClass(scope, classId)
    const marked = new Set(attendance.filter((row) => row.classId === classId).map((row) => row.studentId))
    const unmarkedStudents = students.filter((student) => !marked.has(student.id))
    return {
      id: classId,
      name: room?.name ?? classId,
      room: room?.room ?? '',
      studentCount: students.length,
      unmarked: unmarkedStudents.length,
      unmarkedStudents: unmarkedStudents.map((student) => ({ id: student.id, displayName: student.displayName })),
    }
  })
  const rosterIds = new Set(classes.flatMap((room) => studentsInClass(scope, room.id).map((student) => student.id)))
  const summary = countAttendance(attendance, rosterIds.size)
  const cards = homework
    .filter((item) => classIds.includes(item.classId) && item.lifecycle !== 'archived')
    .map((item) => cardFor(item, scope, statuses, comments, '', actor))
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
  const questions = classIds.flatMap((classId) =>
    homework
      .filter((item) => item.classId === classId)
      .flatMap((item) =>
        openThreads(comments, scope, item.id).map((thread) => ({
          homeworkId: item.id,
          homeworkTitle: item.title,
          ...thread,
        })),
      ),
  )
  return {
    role: 'teacher',
    viewer: publicUser(actor),
    school,
    today,
    classes,
    attendance: summary,
    homework: cards,
    openQuestions: questions,
    meetings: meetings
      .filter((item) => item.teacherId === actor.id)
      .map((item) => meetingDto(item, scope))
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    recentNotes: notes
      .filter((item) => classIds.includes(item.classId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 4)
      .map((item) => noteDto(item, scope)),
    deliveryLabel: SIMULATED_DELIVERY,
  }
}

async function studentDashboard(repo: Repo, actor: User, scope: Scope, school: unknown, today: string): Promise<unknown> {
  const room = classOf(scope, actor.classId)
  const attendance = (await repo.listAttendance()).filter((row) => row.studentId === actor.id)
  const homework = await repo.listHomework()
  const statuses = await repo.listHomeworkStatuses()
  const comments = await repo.listComments()
  const notes = (await repo.listNotes()).filter((item) => item.studentId === actor.id)
  const meetings = (await repo.listMeetings()).filter((item) => item.studentId === actor.id)
  const announcements = (await repo.listAnnouncements()).filter((item) => canSeeAnnouncement(actor, item, scope))
  const cards = homework
    .filter((item) => item.classId === actor.classId && item.lifecycle !== 'draft')
    .map((item) => cardFor(item, scope, statuses, comments, actor.id, actor))
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
  return {
    role: 'student',
    viewer: publicUser(actor),
    school,
    today,
    classRoom: room ?? null,
    attendanceToday: attendance.find((row) => row.date === today) ?? null,
    attendanceHistory: attendance.sort((a, b) => b.date.localeCompare(a.date)),
    homework: cards,
    notes: notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((item) => noteDto(item, scope)),
    meetings: meetings.map((item) => meetingDto(item, scope)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    announcements: announcements
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 4)
      .map((item) => announcementDto(item, scope, [])),
    deliveryLabel: SIMULATED_DELIVERY,
  }
}

async function parentDashboard(ctx: Ctx, actor: User, scope: Scope, school: unknown, today: string): Promise<unknown> {
  const child = assertStudent(scope, focusStudentId(actor, scope, ctx.url.searchParams.get('studentId') ?? ''))
  const children = activeLinks(scope, actor.id).map((link) => {
    const student = assertStudent(scope, link.studentId)
    return { ...publicUser(student), className: classOf(scope, student.classId)?.name ?? '', relationship: link.relationship }
  })
  const attendance = (await ctx.repo.listAttendance()).filter((row) => row.studentId === child.id)
  const homework = await ctx.repo.listHomework()
  const statuses = await ctx.repo.listHomeworkStatuses()
  const comments = await ctx.repo.listComments()
  const notes = (await ctx.repo.listNotes()).filter((item) => item.studentId === child.id)
  const meetings = (await ctx.repo.listMeetings()).filter((item) => item.parentId === actor.id && item.studentId === child.id)
  const announcements = (await ctx.repo.listAnnouncements()).filter((item) => canSeeAnnouncement(actor, item, scope))
  const acks = await ctx.repo.listAcks()
  return {
    role: 'parent',
    viewer: publicUser(actor),
    school,
    today,
    children,
    child: { ...publicUser(child), className: classOf(scope, child.classId)?.name ?? '' },
    classRoom: classOf(scope, child.classId) ?? null,
    attendanceToday: attendance.find((row) => row.date === today) ?? null,
    homework: homework
      .filter((item) => item.classId === child.classId && item.lifecycle !== 'draft')
      .map((item) => cardFor(item, scope, statuses, comments, child.id, actor))
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
    notes: notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((item) => noteDto(item, scope)),
    meetings: meetings.map((item) => meetingDto(item, scope)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    announcements: announcements
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
      .map((item) => announcementDto(item, scope, acks.filter((ack) => ack.userId === actor.id && ack.studentId === child.id))),
    deliveryLabel: SIMULATED_DELIVERY,
  }
}

async function principalDashboard(repo: Repo, actor: User, scope: Scope, school: unknown, today: string): Promise<unknown> {
  const students = scope.users.filter((user) => user.role === 'student' && user.status === 'active')
  const attendance = (await repo.listAttendance()).filter((row) => row.date === today)
  const byClass = scope.classes.map((room) => {
    const roster = studentsInClass(scope, room.id)
    const rows = attendance.filter((row) => row.classId === room.id)
    return { classId: room.id, name: room.name, room: room.room, ...countAttendance(rows, roster.length) }
  })
  const summary = byClass.reduce(
    (total, row) => ({
      present: total.present + row.present,
      absent: total.absent + row.absent,
      late: total.late + row.late,
      excused: total.excused + row.excused,
      unmarked: total.unmarked + row.unmarked,
      total: total.total + row.total,
    }),
    { present: 0, absent: 0, late: 0, excused: 0, unmarked: 0, total: 0 },
  )
  const homework = (await repo.listHomework()).filter((item) => item.lifecycle === 'published')
  const statuses = await repo.listHomeworkStatuses()
  const publishedIds = new Set(homework.map((item) => item.id))
  const relevant = statuses.filter((row) => publishedIds.has(row.homeworkId))
  const notes = await repo.listNotes()
  const meetings = await repo.listMeetings()
  const announcements = await repo.listAnnouncements()
  return {
    role: 'principal',
    viewer: publicUser(actor),
    school,
    today,
    counts: {
      students: students.length,
      classes: scope.classes.length,
      teachers: scope.users.filter((user) => user.role === 'teacher' && user.status === 'active').length,
      parents: scope.users.filter((user) => user.role === 'parent' && user.status === 'active').length,
    },
    attendance: summary,
    byClass,
    homeworkCompletion: {
      published: homework.length,
      complete: relevant.filter((row) => row.state === 'complete').length,
      total: relevant.length,
    },
    meetings: meetings.map((item) => meetingDto(item, scope)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    recentNotes: notes
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
      .map((item) => noteDto(item, scope)),
    announcements: announcements
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 4)
      .map((item) => announcementDto(item, scope, [])),
    deliveryLabel: SIMULATED_DELIVERY,
  }
}

async function adminDashboard(repo: Repo, actor: User, scope: Scope, school: unknown): Promise<unknown> {
  const audit = await repo.listAudit()
  const pendingUsers = scope.users.filter((user) => user.status === 'pending').map(publicUser)
  const reviewLinks = scope.links
    .filter((link) => link.status === 'needs_review')
    .map((link) => ({
      ...link,
      parentName: nameOf(scope, link.parentId),
      studentName: nameOf(scope, link.studentId),
    }))
  return {
    role: 'admin',
    viewer: publicUser(actor),
    school,
    counts: {
      users: scope.users.length,
      students: scope.users.filter((user) => user.role === 'student').length,
      teachers: scope.users.filter((user) => user.role === 'teacher').length,
      parents: scope.users.filter((user) => user.role === 'parent').length,
      classes: scope.classes.length,
      pending: pendingUsers.length,
      linksToReview: reviewLinks.length,
    },
    pendingUsers,
    reviewLinks,
    recentAudit: audit
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 8)
      .map((event) => ({ ...event, actorName: nameOf(scope, event.actorId) })),
    deliveryLabel: SIMULATED_DELIVERY,
  }
}

function countAttendance(rows: Attendance[], total: number) {
  const present = rows.filter((row) => row.status === 'present').length
  const absent = rows.filter((row) => row.status === 'absent').length
  const late = rows.filter((row) => row.status === 'late').length
  const excused = rows.filter((row) => row.status === 'excused').length
  return { present, absent, late, excused, unmarked: Math.max(0, total - rows.length), total }
}

function noteDto(note: ProgressNote, scope: Scope) {
  return {
    ...note,
    studentName: nameOf(scope, note.studentId),
    teacherName: nameOf(scope, note.teacherId),
    className: classOf(scope, note.classId)?.name ?? '',
  }
}

function meetingDto(meeting: Meeting, scope: Scope) {
  return {
    ...meeting,
    studentName: nameOf(scope, meeting.studentId),
    parentName: nameOf(scope, meeting.parentId),
    teacherName: nameOf(scope, meeting.teacherId),
    schedulerName: nameOf(scope, meeting.scheduledBy),
  }
}

function announcementDto(announcement: Announcement, scope: Scope, acks: { announcementId: string; signedName: string; createdAt: string }[]) {
  const ack = acks.find((item) => item.announcementId === announcement.id) ?? null
  return {
    ...announcement,
    authorName: nameOf(scope, announcement.authorId),
    className: announcement.classId ? classOf(scope, announcement.classId)?.name ?? '' : 'Whole school',
    acknowledged: Boolean(ack),
    acknowledgment: ack,
  }
}

async function classes(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const scope = await loadScope(ctx.repo)
  const allowed = visibleClassIds(actor, scope)
  const items = scope.classes
    .filter((room) => actor.role === 'admin' || allowed === 'all' || allowed.includes(room.id))
    .map((room) => ({
      ...room,
      leadTeacherName: nameOf(scope, room.leadTeacherId),
      studentCount: studentsInClass(scope, room.id).length,
      teachers: scope.assignments
        .filter((row) => row.classId === room.id)
        .map((row) => ({ ...row, teacherName: nameOf(scope, row.teacherId) })),
    }))
  return { items }
}

async function homeworkList(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  if (actor.role === 'admin') throw new HttpError(403, 'forbidden', 'Admin accounts do not view homework.')
  const scope = await loadScope(ctx.repo)
  const studentId = focusStudentId(actor, scope, ctx.url.searchParams.get('studentId') ?? '')
  const query = ctx.url.searchParams.get('q') ?? ''
  const subject = ctx.url.searchParams.get('subject') ?? ''
  const lifecycle = ctx.url.searchParams.get('lifecycle') ?? ''
  const state = ctx.url.searchParams.get('state') ?? ''
  const classId = ctx.url.searchParams.get('classId') ?? ''
  const [homework, statuses, comments] = await Promise.all([
    ctx.repo.listHomework(),
    ctx.repo.listHomeworkStatuses(),
    ctx.repo.listComments(),
  ])
  const items = homework
    .filter((item) => homeworkVisible(actor, item, scope, studentId))
    .filter((item) => !classId || item.classId === classId)
    .filter((item) => !subject || item.subject === subject)
    .filter((item) => !lifecycle || item.lifecycle === lifecycle)
    .filter((item) => !query || foldIncludes(`${item.title} ${item.subject} ${item.instructions}`, query))
    .map((item) => cardFor(item, scope, statuses, comments, studentId, actor))
    .filter((item) => !state || actor.role === 'teacher' || actor.role === 'principal' || item.myState === state)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
  return { items, studentId: studentId || null }
}

async function homeworkDetail(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  if (actor.role === 'admin') throw new HttpError(403, 'forbidden', 'Admin accounts do not view homework.')
  const scope = await loadScope(ctx.repo)
  const homework = await ctx.repo.getHomework(ctx.params.id)
  if (!homework) throw new HttpError(404, 'not_found', 'That homework item was not found.')
  const requested = ctx.url.searchParams.get('studentId') ?? ''
  const studentId = actor.role === 'student' || actor.role === 'parent' ? focusStudentId(actor, scope, requested) : requested
  if (!homeworkVisible(actor, homework, scope, studentId || actor.id)) {
    throw new HttpError(403, 'forbidden', 'You cannot view this homework item.')
  }
  const [statuses, comments] = await Promise.all([ctx.repo.listHomeworkStatuses(), ctx.repo.listComments()])
  const card = cardFor(homework, scope, statuses, comments, studentId, actor)
  const showRoster = actor.role === 'teacher' || actor.role === 'principal'
  const roster = showRoster
    ? statuses
        .filter((row) => row.homeworkId === homework.id)
        .map((row) => ({
          ...row,
          studentName: nameOf(scope, row.studentId),
        }))
    : null
  let thread = null
  if (studentId) {
    const student = assertStudent(scope, studentId)
    if (!canReadThread(actor, student, scope)) {
      if (actor.role !== 'principal') throw new HttpError(403, 'forbidden', 'You cannot read this private thread.')
    } else {
      thread = comments
        .filter((row) => row.homeworkId === homework.id && row.studentId === studentId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((row) => ({
          ...row,
          authorName: nameOf(scope, row.authorId),
          authorRole: scope.users.find((user) => user.id === row.authorId)?.role ?? 'student',
        }))
    }
  }
  const imageDataUrl = homework.hasImage ? await ctx.repo.readAttachment(homework.id) : null
  return { homework: card, imageDataUrl, statuses: roster, comments: thread, studentId: studentId || null, deliveryLabel: SIMULATED_DELIVERY }
}

async function homeworkCreate(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const body = homeworkCreateSchema.parse(await readJson(ctx.request))
  const scope = await loadScope(ctx.repo)
  if (actor.role !== 'teacher' || !teaches(scope, actor.id, body.classId)) {
    throw new HttpError(403, 'forbidden', 'You can only post homework to a class assigned to you.')
  }
  const image = parseOptionalImage(body.imageDataUrl, body.imageName)
  const now = new Date().toISOString()
  const homework: Homework = {
    id: crypto.randomUUID(),
    classId: body.classId,
    teacherId: actor.id,
    subject: body.subject,
    title: body.title,
    instructions: body.instructions,
    dueAt: body.dueAt,
    lifecycle: body.lifecycle,
    hasImage: Boolean(image),
    imageName: image?.name ?? null,
    imageMime: image?.mime ?? null,
    imageBytes: image?.bytes ?? null,
    createdAt: now,
    updatedAt: now,
  }
  await ctx.repo.insertHomework(homework)
  if (image) await ctx.repo.saveAttachment(homework.id, image.dataUrl)
  const students = studentsInClass(scope, body.classId)
  for (const student of students) {
    await ctx.repo.upsertHomeworkStatus({
      id: crypto.randomUUID(),
      homeworkId: homework.id,
      studentId: student.id,
      state: 'pending',
      completedAt: null,
      flagReason: null,
      updatedAt: now,
    })
    if (homework.lifecycle === 'published') {
      await pushNotice(ctx.repo, {
        userId: student.id,
        kind: 'homework',
        title: `New homework: ${homework.title}`,
        body: `${homework.subject} is on your diary. No email or SMS was sent.`,
        href: `/homework/${homework.id}`,
      })
      for (const parentId of activeGuardianIds(scope, student.id)) {
        await pushNotice(ctx.repo, {
          userId: parentId,
          kind: 'homework',
          title: `Homework for ${student.displayName}`,
          body: `${homework.title} was posted. No email or SMS was sent.`,
          href: `/homework/${homework.id}?studentId=${student.id}`,
        })
      }
    }
  }
  return { id: homework.id, deliveryLabel: SIMULATED_DELIVERY }
}

async function homeworkPatch(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const body = homeworkPatchSchema.parse(await readJson(ctx.request))
  const scope = await loadScope(ctx.repo)
  const existing = await ctx.repo.getHomework(ctx.params.id)
  if (!existing) throw new HttpError(404, 'not_found', 'That homework item was not found.')
  if (actor.role !== 'teacher' || existing.teacherId !== actor.id || !teaches(scope, actor.id, existing.classId)) {
    throw new HttpError(403, 'forbidden', 'You can only edit homework you posted for your class.')
  }
  const image = parseOptionalImage(body.imageDataUrl, body.imageName)
  const next: Homework = {
    ...existing,
    subject: body.subject ?? existing.subject,
    title: body.title ?? existing.title,
    instructions: body.instructions ?? existing.instructions,
    dueAt: body.dueAt ?? existing.dueAt,
    lifecycle: body.lifecycle ?? existing.lifecycle,
    updatedAt: new Date().toISOString(),
  }
  if (image === null) {
    next.hasImage = false
    next.imageName = null
    next.imageMime = null
    next.imageBytes = null
    await ctx.repo.saveAttachment(existing.id, null)
  } else if (image) {
    next.hasImage = true
    next.imageName = image.name
    next.imageMime = image.mime
    next.imageBytes = image.bytes
    await ctx.repo.saveAttachment(existing.id, image.dataUrl)
  }
  await ctx.repo.updateHomework(next)
  return { id: next.id }
}

async function homeworkComplete(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  if (actor.role !== 'student') throw new HttpError(403, 'forbidden', 'Only the student can mark this homework complete.')
  const homework = await ctx.repo.getHomework(ctx.params.id)
  if (!homework || homework.classId !== actor.classId || homework.lifecycle === 'draft') {
    throw new HttpError(404, 'not_found', 'That homework item was not found.')
  }
  const statuses = await ctx.repo.listHomeworkStatuses()
  const existing = statuses.find((row) => row.homeworkId === homework.id && row.studentId === actor.id)
  const now = new Date().toISOString()
  await ctx.repo.upsertHomeworkStatus({
    id: existing?.id ?? crypto.randomUUID(),
    homeworkId: homework.id,
    studentId: actor.id,
    state: 'complete',
    completedAt: now,
    flagReason: null,
    updatedAt: now,
  })
  await pushNotice(ctx.repo, {
    userId: homework.teacherId,
    kind: 'homework',
    title: `${actor.displayName} marked homework complete`,
    body: `${homework.title}. No email or SMS was sent.`,
    href: `/homework/${homework.id}?studentId=${actor.id}`,
  })
  return { state: 'complete' as const, deliveryLabel: SIMULATED_DELIVERY }
}

async function homeworkFlag(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const body = flagSchema.parse(await readJson(ctx.request))
  const scope = await loadScope(ctx.repo)
  const homework = await ctx.repo.getHomework(ctx.params.id)
  if (!homework) throw new HttpError(404, 'not_found', 'That homework item was not found.')
  if (actor.role !== 'teacher' || !teaches(scope, actor.id, homework.classId)) {
    throw new HttpError(403, 'forbidden', 'Only the assigned teacher can flag this work.')
  }
  const student = assertStudent(scope, body.studentId)
  if (student.classId !== homework.classId) throw new HttpError(400, 'validation', 'That student is not in this class.')
  const statuses = await ctx.repo.listHomeworkStatuses()
  const existing = statuses.find((row) => row.homeworkId === homework.id && row.studentId === student.id)
  const now = new Date().toISOString()
  await ctx.repo.upsertHomeworkStatus({
    id: existing?.id ?? crypto.randomUUID(),
    homeworkId: homework.id,
    studentId: student.id,
    state: 'flagged',
    completedAt: existing?.completedAt ?? null,
    flagReason: body.reason,
    updatedAt: now,
  })
  await pushNotice(ctx.repo, {
    userId: student.id,
    kind: 'homework',
    title: 'Homework needs another look',
    body: `${homework.title}: ${body.reason} No email or SMS was sent.`,
    href: `/homework/${homework.id}`,
  })
  for (const parentId of activeGuardianIds(scope, student.id)) {
    await pushNotice(ctx.repo, {
      userId: parentId,
      kind: 'homework',
      title: `Follow-up for ${student.displayName}`,
      body: `${homework.title} was flagged. No email or SMS was sent.`,
      href: `/homework/${homework.id}?studentId=${student.id}`,
    })
  }
  return { state: 'flagged' as const, deliveryLabel: SIMULATED_DELIVERY }
}

async function commentsCreate(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const body = commentSchema.parse(await readJson(ctx.request))
  const scope = await loadScope(ctx.repo)
  const homework = await ctx.repo.getHomework(ctx.params.id)
  if (!homework || homework.lifecycle === 'draft') throw new HttpError(404, 'not_found', 'That homework item was not found.')
  const student = assertStudent(scope, actor.role === 'student' ? actor.id : body.studentId)
  if (actor.role === 'student' && body.studentId !== actor.id) {
    throw new HttpError(403, 'forbidden', 'You can only ask about your own homework.')
  }
  if (actor.role === 'parent' || actor.role === 'admin' || actor.role === 'principal') {
    throw new HttpError(403, 'forbidden', 'Only the student and the assigned teacher can write in this thread.')
  }
  if (!canReadThread(actor, student, scope) || student.classId !== homework.classId) {
    throw new HttpError(403, 'forbidden', 'You cannot write in this private thread.')
  }
  const now = new Date().toISOString()
  const comment: HomeworkComment = {
    id: crypto.randomUUID(),
    homeworkId: homework.id,
    studentId: student.id,
    authorId: actor.id,
    body: body.body,
    createdAt: now,
  }
  await ctx.repo.insertComment(comment)
  if (actor.role === 'student') {
    await pushNotice(ctx.repo, {
      userId: homework.teacherId,
      kind: 'homework_question',
      title: `Question from ${actor.displayName}`,
      body: `${homework.title}. No email or SMS was sent.`,
      href: `/homework/${homework.id}?studentId=${student.id}`,
    })
  } else {
    await pushNotice(ctx.repo, {
      userId: student.id,
      kind: 'homework_reply',
      title: `${actor.displayName} replied`,
      body: `${homework.title}. No email or SMS was sent.`,
      href: `/homework/${homework.id}`,
    })
    for (const parentId of activeGuardianIds(scope, student.id)) {
      await pushNotice(ctx.repo, {
        userId: parentId,
        kind: 'homework_reply',
        title: `Reply about ${student.displayName}'s homework`,
        body: `${homework.title}. No email or SMS was sent.`,
        href: `/homework/${homework.id}?studentId=${student.id}`,
      })
    }
  }
  return { id: comment.id, deliveryLabel: SIMULATED_DELIVERY }
}

async function attendanceList(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  if (actor.role === 'admin') throw new HttpError(403, 'forbidden', 'Admin accounts cannot view attendance.')
  const scope = await loadScope(ctx.repo)
  const classId = ctx.url.searchParams.get('classId') ?? ''
  const date = ctx.url.searchParams.get('date') ?? todayUtc()
  const studentId = ctx.url.searchParams.get('studentId') ?? ''
  const all = await ctx.repo.listAttendance()
  if (actor.role === 'teacher' || actor.role === 'principal') {
    if (actor.role === 'teacher') {
      if (!classId || !teaches(scope, actor.id, classId)) {
        throw new HttpError(403, 'forbidden', 'You can only open attendance for your assigned classes.')
      }
    }
    const roomId = classId || (actor.role === 'principal' ? scope.classes[0]?.id ?? '' : '')
    if (!roomId) return { mode: 'roster', date, students: [], summary: countAttendance([], 0) }
    const room = classOf(scope, roomId)
    if (!room) throw new HttpError(404, 'not_found', 'That class was not found.')
    if (actor.role === 'principal' && classId && !room) throw new HttpError(404, 'not_found', 'That class was not found.')
    const students = studentsInClass(scope, roomId)
    const rows = all.filter((row) => row.classId === roomId && row.date === date)
    return {
      mode: 'roster',
      date,
      classId: roomId,
      className: room.name,
      room: room.room,
      summary: countAttendance(rows, students.length),
      students: students.map((student) => {
        const record = rows.find((row) => row.studentId === student.id) ?? null
        return {
          studentId: student.id,
          displayName: student.displayName,
          initials: student.initials,
          studentNumber: student.studentNumber,
          status: record?.status ?? null,
          note: record?.note ?? '',
          guardians: scope.links
            .filter((link) => link.studentId === student.id && link.status === 'active')
            .map((link) => ({ name: nameOf(scope, link.parentId), relationship: link.relationship })),
        }
      }),
      deliveryLabel: SIMULATED_DELIVERY,
    }
  }
  const focus = focusStudentId(actor, scope, studentId)
  const student = assertStudent(scope, focus)
  assertCanReadStudent(actor, student, scope)
  const items = all
    .filter((row) => row.studentId === student.id)
    .filter((row) => !classId || row.classId === classId)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((row) => ({ ...row, className: classOf(scope, row.classId)?.name ?? '', recorderName: nameOf(scope, row.recordedBy) }))
  return {
    mode: 'history',
    student: publicUser(student),
    items,
    today: items.find((row) => row.date === todayUtc()) ?? null,
    deliveryLabel: SIMULATED_DELIVERY,
  }
}

async function attendanceSave(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const body = attendanceSaveSchema.parse(await readJson(ctx.request))
  const scope = await loadScope(ctx.repo)
  assertCanWriteAttendance(actor, body.classId, scope)
  const allowed = new Set(studentsInClass(scope, body.classId).map((student) => student.id))
  const existing = (await ctx.repo.listAttendance()).filter((row) => row.classId === body.classId && row.date === body.date)
  const now = new Date().toISOString()
  const alerted: string[] = []
  for (const record of body.records) {
    if (!allowed.has(record.studentId)) {
      throw new HttpError(400, 'validation', 'Every student must belong to the selected class.')
    }
    const previous = existing.find((row) => row.studentId === record.studentId)
    await ctx.repo.upsertAttendance({
      id: previous?.id ?? crypto.randomUUID(),
      classId: body.classId,
      studentId: record.studentId,
      date: body.date,
      status: record.status,
      note: record.note ?? null,
      recordedBy: actor.id,
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
    })
    const changed = !previous || previous.status !== record.status
    if (changed && (record.status === 'absent' || record.status === 'late')) {
      const student = assertStudent(scope, record.studentId)
      for (const parentId of activeGuardianIds(scope, student.id)) {
        await pushNotice(ctx.repo, {
          userId: parentId,
          kind: 'attendance',
          title: `${student.displayName} was marked ${record.status}`,
          body: `${classOf(scope, body.classId)?.name ?? 'Class'} · ${body.date}. No email or SMS was sent.`,
          href: `/attendance?studentId=${student.id}`,
        })
        alerted.push(parentId)
      }
    }
  }
  await recordAudit(ctx.repo, actor.id, 'attendance.save', 'attendance', body.classId, {
    date: body.date,
    count: body.records.length,
    alertedGuardians: alerted.length,
    delivery: SIMULATED_DELIVERY,
  })
  return {
    saved: body.records.length,
    guardiansNotified: alerted.length,
    deliveryLabel: SIMULATED_DELIVERY,
    message: 'Attendance saved. Guardian notices were stored in the app. No email or SMS was sent.',
  }
}

async function progressList(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  if (actor.role === 'admin') throw new HttpError(403, 'forbidden', 'Admin accounts cannot view progress notes.')
  const scope = await loadScope(ctx.repo)
  const requested = ctx.url.searchParams.get('studentId') ?? ''
  const query = ctx.url.searchParams.get('q') ?? ''
  let notes = await ctx.repo.listNotes()
  if (actor.role === 'student' || actor.role === 'parent') {
    const studentId = focusStudentId(actor, scope, requested)
    notes = notes.filter((note) => note.studentId === studentId)
  } else if (requested) {
    const student = assertStudent(scope, requested)
    assertCanReadStudent(actor, student, scope)
    notes = notes.filter((note) => note.studentId === requested)
  } else if (actor.role === 'teacher') {
    const classIds = new Set(scope.assignments.filter((row) => row.teacherId === actor.id).map((row) => row.classId))
    notes = notes.filter((note) => classIds.has(note.classId))
  }
  const items = notes
    .map((note) => noteDto(note, scope))
    .filter((note) => !query || foldIncludes(`${note.subject} ${note.body} ${note.studentName}`, query))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return { items }
}

async function progressDetail(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  if (actor.role === 'admin') throw new HttpError(403, 'forbidden', 'Admin accounts cannot view progress notes.')
  const note = await ctx.repo.getNote(ctx.params.id)
  if (!note) throw new HttpError(404, 'not_found', 'That progress note was not found.')
  const scope = await loadScope(ctx.repo)
  const student = assertStudent(scope, note.studentId)
  assertCanReadStudent(actor, student, scope)
  return { note: noteDto(note, scope) }
}

async function progressCreate(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const body = progressCreateSchema.parse(await readJson(ctx.request))
  const scope = await loadScope(ctx.repo)
  if (actor.role !== 'teacher') throw new HttpError(403, 'forbidden', 'Only a teacher can write a progress note.')
  const student = assertStudent(scope, body.studentId)
  if (!student.classId || !teaches(scope, actor.id, student.classId)) {
    throw new HttpError(403, 'forbidden', 'You can only write notes for students in your classes.')
  }
  const now = new Date().toISOString()
  const note: ProgressNote = {
    id: crypto.randomUUID(),
    studentId: student.id,
    teacherId: actor.id,
    classId: student.classId,
    subject: body.subject,
    body: body.body,
    createdAt: now,
    updatedAt: now,
  }
  await ctx.repo.insertNote(note)
  await pushNotice(ctx.repo, {
    userId: student.id,
    kind: 'progress',
    title: 'New progress note',
    body: `${body.subject}. No email or SMS was sent.`,
    href: `/progress/${note.id}`,
  })
  for (const parentId of activeGuardianIds(scope, student.id)) {
    await pushNotice(ctx.repo, {
      userId: parentId,
      kind: 'progress',
      title: `Note about ${student.displayName}`,
      body: `${body.subject}. No email or SMS was sent.`,
      href: `/progress/${note.id}`,
    })
  }
  return { id: note.id, deliveryLabel: SIMULATED_DELIVERY }
}

async function progressPatch(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const body = progressPatchSchema.parse(await readJson(ctx.request))
  const note = await ctx.repo.getNote(ctx.params.id)
  if (!note) throw new HttpError(404, 'not_found', 'That progress note was not found.')
  if (actor.role !== 'teacher' || note.teacherId !== actor.id) {
    throw new HttpError(403, 'forbidden', 'Only the teacher who wrote this note can edit it.')
  }
  const next: ProgressNote = {
    ...note,
    subject: body.subject ?? note.subject,
    body: body.body ?? note.body,
    updatedAt: new Date().toISOString(),
  }
  await ctx.repo.updateNote(next)
  return { id: next.id }
}

async function meetingsList(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const scope = await loadScope(ctx.repo)
  const query = ctx.url.searchParams.get('q') ?? ''
  const status = ctx.url.searchParams.get('status') ?? ''
  const studentId = ctx.url.searchParams.get('studentId') ?? ''
  let meetings = await ctx.repo.listMeetings()
  if (actor.role === 'admin') throw new HttpError(403, 'forbidden', 'Admin accounts do not manage meetings.')
  if (actor.role === 'teacher') meetings = meetings.filter((item) => item.teacherId === actor.id)
  if (actor.role === 'parent') meetings = meetings.filter((item) => item.parentId === actor.id)
  if (actor.role === 'student') meetings = meetings.filter((item) => item.studentId === actor.id)
  if (studentId) {
    if (actor.role === 'parent' || actor.role === 'student') assertCanReadStudent(actor, assertStudent(scope, studentId), scope)
    meetings = meetings.filter((item) => item.studentId === studentId)
  }
  const items = meetings
    .map((item) => meetingDto(item, scope))
    .filter((item) => !status || item.response === status)
    .filter((item) => !query || foldIncludes(`${item.title} ${item.agenda} ${item.studentName} ${item.teacherName}`, query))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  return { items, deliveryLabel: SIMULATED_DELIVERY }
}

async function meetingsCreate(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const body = meetingCreateSchema.parse(await readJson(ctx.request))
  if (new Date(body.endsAt).getTime() <= new Date(body.startsAt).getTime()) {
    throw new HttpError(400, 'validation', 'The end time must be after the start time.')
  }
  const scope = await loadScope(ctx.repo)
  const student = assertStudent(scope, body.studentId)
  const parent = scope.users.find((user) => user.id === body.parentId)
  const teacher = scope.users.find((user) => user.id === body.teacherId)
  if (!parent || parent.role !== 'parent' || parent.status !== 'active') {
    throw new HttpError(400, 'validation', 'Choose an active parent account.')
  }
  if (!teacher || teacher.role !== 'teacher' || teacher.status !== 'active') {
    throw new HttpError(400, 'validation', 'Choose an active teacher.')
  }
  if (!student.classId || !teaches(scope, teacher.id, student.classId)) {
    throw new HttpError(400, 'validation', 'That teacher is not assigned to the student’s class.')
  }
  if (!activeLinks(scope, parent.id).some((link) => link.studentId === student.id)) {
    throw new HttpError(400, 'validation', 'That parent is not actively linked to the student.')
  }
  if (actor.role === 'teacher') {
    if (actor.id !== teacher.id || !teaches(scope, actor.id, student.classId)) {
      throw new HttpError(403, 'forbidden', 'You can only schedule meetings for your own classes.')
    }
  } else if (actor.role !== 'principal') {
    throw new HttpError(403, 'forbidden', 'Only the principal or the assigned teacher can schedule a meeting.')
  }
  const now = new Date().toISOString()
  const meeting: Meeting = {
    id: crypto.randomUUID(),
    title: body.title,
    studentId: student.id,
    parentId: parent.id,
    teacherId: teacher.id,
    scheduledBy: actor.id,
    startsAt: body.startsAt,
    endsAt: body.endsAt,
    location: body.location,
    agenda: body.agenda,
    response: 'pending',
    createdAt: now,
    updatedAt: now,
  }
  await ctx.repo.insertMeeting(meeting)
  await pushNotice(ctx.repo, {
    userId: parent.id,
    kind: 'meeting',
    title: `Meeting invitation: ${meeting.title}`,
    body: `For ${student.displayName}. Accept or decline in Meetings. No email or SMS was sent.`,
    href: '/meetings',
  })
  if (teacher.id !== actor.id) {
    await pushNotice(ctx.repo, {
      userId: teacher.id,
      kind: 'meeting',
      title: `Meeting scheduled: ${meeting.title}`,
      body: `${student.displayName}. No email or SMS was sent.`,
      href: '/meetings',
    })
  }
  return { id: meeting.id, deliveryLabel: SIMULATED_DELIVERY, message: 'Invitation stored in the app. No email or SMS was sent.' }
}

async function meetingsRespond(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const body = meetingRespondSchema.parse(await readJson(ctx.request))
  const meeting = await ctx.repo.getMeeting(ctx.params.id)
  if (!meeting) throw new HttpError(404, 'not_found', 'That meeting was not found.')
  if (actor.role !== 'parent' || meeting.parentId !== actor.id) {
    throw new HttpError(403, 'forbidden', 'Only the invited parent can accept or decline.')
  }
  const next: Meeting = { ...meeting, response: body.decision, updatedAt: new Date().toISOString() }
  await ctx.repo.updateMeeting(next)
  const label = body.decision === 'accepted' ? 'accepted' : 'declined'
  for (const userId of new Set([meeting.teacherId, meeting.scheduledBy])) {
    if (userId === actor.id) continue
    await pushNotice(ctx.repo, {
      userId,
      kind: 'meeting',
      title: `Meeting ${label}`,
      body: `${actor.displayName} ${label} “${meeting.title}”. No email or SMS was sent.`,
      href: '/meetings',
    })
  }
  return { response: next.response, deliveryLabel: SIMULATED_DELIVERY }
}

async function announcementsList(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const scope = await loadScope(ctx.repo)
  const query = ctx.url.searchParams.get('q') ?? ''
  const scopeFilter = ctx.url.searchParams.get('scope') ?? ''
  const studentId = actor.role === 'parent' ? focusStudentId(actor, scope, ctx.url.searchParams.get('studentId') ?? '') : actor.role === 'student' ? actor.id : ctx.url.searchParams.get('studentId') ?? ''
  const acks = await ctx.repo.listAcks()
  const mine = acks.filter((ack) => ack.userId === actor.id && (!studentId || ack.studentId === studentId))
  const items = (await ctx.repo.listAnnouncements())
    .filter((item) => canSeeAnnouncement(actor, item, scope))
    .filter((item) => {
      if (actor.role !== 'parent' || !studentId || item.scope !== 'class') return true
      return item.classId === scope.users.find((user) => user.id === studentId)?.classId
    })
    .filter((item) => !scopeFilter || item.scope === scopeFilter)
    .map((item) => announcementDto(item, scope, mine))
    .filter((item) => !query || foldIncludes(`${item.title} ${item.body} ${item.authorName}`, query))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return { items, studentId: studentId || null, deliveryLabel: SIMULATED_DELIVERY }
}

async function announcementsCreate(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const body = announcementCreateSchema.parse(await readJson(ctx.request))
  const scope = await loadScope(ctx.repo)
  if (body.scope === 'school') {
    if (actor.role !== 'principal') throw new HttpError(403, 'forbidden', 'Only the principal can publish a school announcement.')
  } else {
    if (!body.classId) throw new HttpError(400, 'validation', 'Choose a class for this announcement.')
    if (actor.role === 'teacher' && !teaches(scope, actor.id, body.classId)) {
      throw new HttpError(403, 'forbidden', 'You can only publish announcements for your classes.')
    } else if (actor.role !== 'teacher' && actor.role !== 'principal') {
      throw new HttpError(403, 'forbidden', 'You cannot publish announcements.')
    }
  }
  const now = new Date().toISOString()
  const announcement: Announcement = {
    id: crypto.randomUUID(),
    scope: body.scope,
    classId: body.scope === 'class' ? body.classId ?? null : null,
    authorId: actor.id,
    title: body.title,
    body: body.body,
    requiresAck: Boolean(body.requiresAck) && actor.role === 'principal',
    createdAt: now,
    updatedAt: now,
  }
  await ctx.repo.insertAnnouncement(announcement)
  const recipients = new Set<string>()
  if (announcement.scope === 'school') {
    for (const user of scope.users) {
      if (user.id !== actor.id && user.status === 'active' && user.role !== 'admin') recipients.add(user.id)
    }
  } else if (announcement.classId) {
    for (const student of studentsInClass(scope, announcement.classId)) {
      recipients.add(student.id)
      for (const parentId of activeGuardianIds(scope, student.id)) recipients.add(parentId)
    }
  }
  for (const userId of recipients) {
    await pushNotice(ctx.repo, {
      userId,
      kind: 'announcement',
      title: announcement.title,
      body: 'A new announcement is in the diary. No email or SMS was sent.',
      href: '/announcements',
    })
  }
  return { id: announcement.id, notified: recipients.size, deliveryLabel: SIMULATED_DELIVERY }
}

async function announcementsAck(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const body = acknowledgeSchema.parse(await readJson(ctx.request))
  if (actor.role !== 'parent') throw new HttpError(403, 'forbidden', 'A linked parent acknowledges this notice.')
  const announcement = await ctx.repo.getAnnouncement(ctx.params.id)
  if (!announcement) throw new HttpError(404, 'not_found', 'That announcement was not found.')
  if (!announcement.requiresAck) throw new HttpError(400, 'validation', 'This notice does not ask for an acknowledgment.')
  const scope = await loadScope(ctx.repo)
  const student = assertStudent(scope, body.studentId)
  assertCanReadStudent(actor, student, scope)
  if (!canSeeAnnouncement(actor, announcement, scope)) throw new HttpError(403, 'forbidden', 'You cannot acknowledge this notice.')
  const existing = (await ctx.repo.listAcks()).find(
    (ack) => ack.announcementId === announcement.id && ack.userId === actor.id && ack.studentId === student.id,
  )
  if (existing) return { id: existing.id, alreadyRecorded: true }
  const ack = {
    id: crypto.randomUUID(),
    announcementId: announcement.id,
    userId: actor.id,
    studentId: student.id,
    signedName: body.signedName,
    createdAt: new Date().toISOString(),
  }
  await ctx.repo.insertAck(ack)
  return {
    id: ack.id,
    message: 'Acknowledgment stored in the diary. This is not a legally binding e-sign service, and no email was sent.',
    deliveryLabel: SIMULATED_DELIVERY,
  }
}

async function notificationsList(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const items = (await ctx.repo.listNotifications())
    .filter((item) => item.userId === actor.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return { items, unread: items.filter((item) => !item.readAt).length, deliveryLabel: SIMULATED_DELIVERY }
}

async function notificationsRead(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const items = await ctx.repo.listNotifications()
  const item = items.find((row) => row.id === ctx.params.id)
  if (!item || item.userId !== actor.id) throw new HttpError(404, 'not_found', 'That notification was not found.')
  const next = { ...item, readAt: item.readAt ?? new Date().toISOString() }
  await ctx.repo.updateNotification(next)
  return { id: next.id, readAt: next.readAt }
}

async function notificationsReadAll(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  const now = new Date().toISOString()
  const items = (await ctx.repo.listNotifications()).filter((item) => item.userId === actor.id && !item.readAt)
  for (const item of items) await ctx.repo.updateNotification({ ...item, readAt: now })
  return { updated: items.length }
}

async function adminUsers(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  requireAdmin(actor)
  const scope = await loadScope(ctx.repo)
  const query = ctx.url.searchParams.get('q') ?? ''
  const role = ctx.url.searchParams.get('role') ?? ''
  const status = ctx.url.searchParams.get('status') ?? ''
  const items = scope.users
    .filter((user) => !role || user.role === role)
    .filter((user) => !status || user.status === status)
    .filter((user) => !query || foldIncludes(`${user.displayName} ${user.email} ${user.studentNumber ?? ''}`, query))
    .map((user) => ({
      ...publicUser(user),
      email: user.email,
      className: classOf(scope, user.classId)?.name ?? '',
      links: scope.links
        .filter((link) => link.parentId === user.id || link.studentId === user.id)
        .map((link) => ({
          id: link.id,
          status: link.status,
          relationship: link.relationship,
          otherName: nameOf(scope, link.parentId === user.id ? link.studentId : link.parentId),
        })),
    }))
  return { items }
}

async function adminCreateUser(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  requireAdmin(actor)
  const body = userCreateSchema.parse(await readJson(ctx.request))
  const scope = await loadScope(ctx.repo)
  if (scope.users.some((user) => user.email.toLowerCase() === body.email.toLowerCase())) {
    throw new HttpError(400, 'validation', 'That email is already used by a demo account.')
  }
  if (body.role === 'student') {
    if (!body.classId || !classOf(scope, body.classId)) throw new HttpError(400, 'validation', 'Choose a class for the student.')
  }
  const now = new Date().toISOString()
  const user: User = {
    id: crypto.randomUUID(),
    email: body.email.toLowerCase(),
    displayName: body.displayName,
    role: body.role,
    status: body.status ?? 'active',
    initials: initialsFrom(body.displayName),
    classId: body.role === 'student' ? body.classId ?? null : null,
    studentNumber: null,
    listedInDemo: true,
    preferences: { timeStyle: 'medium' },
    createdAt: now,
    updatedAt: now,
  }
  await ctx.repo.insertUser(user)
  await recordAudit(ctx.repo, actor.id, 'user.create', 'user', user.id, { role: user.role, status: user.status })
  return { id: user.id }
}

async function adminPatchUser(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  requireAdmin(actor)
  const body = userPatchSchema.parse(await readJson(ctx.request))
  const scope = await loadScope(ctx.repo)
  const user = scope.users.find((item) => item.id === ctx.params.id)
  if (!user) throw new HttpError(404, 'not_found', 'That account was not found.')
  if (body.status === 'deactivated' && user.id === actor.id) {
    throw new HttpError(400, 'validation', 'You cannot deactivate the account you are using.')
  }
  if (body.classId && user.role !== 'student') throw new HttpError(400, 'validation', 'Only students have a class placement.')
  if (body.classId && !classOf(scope, body.classId)) throw new HttpError(400, 'validation', 'That class was not found.')
  const next: User = {
    ...user,
    displayName: body.displayName ?? user.displayName,
    initials: body.displayName ? initialsFrom(body.displayName) : user.initials,
    status: body.status ?? user.status,
    classId: body.classId === undefined ? user.classId : body.classId,
    updatedAt: new Date().toISOString(),
  }
  await ctx.repo.updateUser(next)
  await recordAudit(ctx.repo, actor.id, 'user.update', 'user', user.id, body)
  return { id: next.id, status: next.status }
}

async function adminAssign(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  requireAdmin(actor)
  const body = assignmentSchema.parse(await readJson(ctx.request))
  const scope = await loadScope(ctx.repo)
  const teacher = scope.users.find((user) => user.id === body.teacherId)
  if (!teacher || teacher.role !== 'teacher') throw new HttpError(400, 'validation', 'Choose a teacher account.')
  if (!classOf(scope, body.classId)) throw new HttpError(400, 'validation', 'That class was not found.')
  if (scope.assignments.some((row) => row.teacherId === body.teacherId && row.classId === body.classId)) {
    throw new HttpError(400, 'validation', 'That teacher is already assigned to this class.')
  }
  const row = { id: crypto.randomUUID(), teacherId: body.teacherId, classId: body.classId, isLead: Boolean(body.isLead) }
  await ctx.repo.insertAssignment(row)
  if (row.isLead) {
    const room = classOf(scope, body.classId)
    if (room) await ctx.repo.updateClass({ ...room, leadTeacherId: teacher.id })
  }
  await recordAudit(ctx.repo, actor.id, 'teacher.assign', 'teacher_assignment', row.id, row)
  return { id: row.id }
}

async function adminUnassign(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  requireAdmin(actor)
  const scope = await loadScope(ctx.repo)
  const row = scope.assignments.find((item) => item.id === ctx.params.id)
  if (!row) throw new HttpError(404, 'not_found', 'That assignment was not found.')
  await ctx.repo.deleteAssignment(row.id)
  await recordAudit(ctx.repo, actor.id, 'teacher.unassign', 'teacher_assignment', row.id, row)
  return { ok: true }
}

async function adminCreateLink(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  requireAdmin(actor)
  const body = linkCreateSchema.parse(await readJson(ctx.request))
  const scope = await loadScope(ctx.repo)
  const parent = scope.users.find((user) => user.id === body.parentId)
  const student = scope.users.find((user) => user.id === body.studentId)
  if (!parent || parent.role !== 'parent') throw new HttpError(400, 'validation', 'Choose a parent account.')
  if (!student || student.role !== 'student') throw new HttpError(400, 'validation', 'Choose a student account.')
  if (scope.links.some((link) => link.parentId === parent.id && link.studentId === student.id)) {
    throw new HttpError(400, 'validation', 'Those accounts are already linked.')
  }
  const link = {
    id: crypto.randomUUID(),
    parentId: parent.id,
    studentId: student.id,
    relationship: body.relationship,
    status: body.status ?? 'needs_review',
    createdAt: new Date().toISOString(),
  }
  await ctx.repo.insertLink(link)
  await recordAudit(ctx.repo, actor.id, 'guardian_link.create', 'guardian_link', link.id, link)
  return { id: link.id }
}

async function adminPatchLink(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  requireAdmin(actor)
  const body = linkPatchSchema.parse(await readJson(ctx.request))
  const scope = await loadScope(ctx.repo)
  const link = scope.links.find((item) => item.id === ctx.params.id)
  if (!link) throw new HttpError(404, 'not_found', 'That link was not found.')
  const next = { ...link, status: body.status, relationship: body.relationship ?? link.relationship }
  await ctx.repo.updateLink(next)
  await recordAudit(ctx.repo, actor.id, 'guardian_link.update', 'guardian_link', link.id, body)
  return { id: next.id, status: next.status }
}

async function adminSettings(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  requireAdmin(actor)
  const body = settingsPatchSchema.parse(await readJson(ctx.request))
  const current = await ctx.repo.getSettings()
  if (!current) throw new HttpError(500, 'internal', 'School settings are missing.')
  const next = {
    ...current,
    schoolName: body.schoolName ?? current.schoolName,
    academicYear: body.academicYear ?? current.academicYear,
    termLabel: body.termLabel ?? current.termLabel,
    updatedAt: new Date().toISOString(),
  }
  await ctx.repo.saveSettings(next)
  await recordAudit(ctx.repo, actor.id, 'settings.update', 'school_settings', next.id, body)
  return { settings: next }
}

async function adminPatchClass(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  requireAdmin(actor)
  const body = classPatchSchema.parse(await readJson(ctx.request))
  const scope = await loadScope(ctx.repo)
  const room = classOf(scope, ctx.params.id)
  if (!room) throw new HttpError(404, 'not_found', 'That class was not found.')
  const next = {
    ...room,
    name: body.name ?? room.name,
    room: body.room ?? room.room,
    gradeLabel: body.gradeLabel ?? room.gradeLabel,
  }
  await ctx.repo.updateClass(next)
  await recordAudit(ctx.repo, actor.id, 'class.update', 'class', room.id, body)
  return { id: next.id }
}

async function adminAudit(ctx: Ctx): Promise<unknown> {
  const actor = me(ctx)
  requireAdmin(actor)
  const scope = await loadScope(ctx.repo)
  const query = ctx.url.searchParams.get('q') ?? ''
  const items = (await ctx.repo.listAudit())
    .map((event) => ({ ...event, actorName: nameOf(scope, event.actorId) }))
    .filter((event) => !query || foldIncludes(`${event.action} ${event.actorName} ${event.detailJson}`, query))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return { items }
}

const routes: Route[] = [
  { method: 'GET', path: '/api/health', auth: false, handler: health },
  { method: 'GET', path: '/api/demo/profiles', auth: false, handler: profiles },
  { method: 'POST', path: '/api/demo/reset', auth: true, handler: resetDemo },
  { method: 'GET', path: '/api/me', auth: true, handler: currentUser },
  { method: 'PATCH', path: '/api/me/preferences', auth: true, handler: savePreferences },
  { method: 'GET', path: '/api/dashboard', auth: true, handler: dashboard },
  { method: 'GET', path: '/api/classes', auth: true, handler: classes },
  { method: 'GET', path: '/api/homework', auth: true, handler: homeworkList },
  { method: 'POST', path: '/api/homework', auth: true, handler: homeworkCreate },
  { method: 'GET', path: '/api/homework/:id', auth: true, handler: homeworkDetail },
  { method: 'PATCH', path: '/api/homework/:id', auth: true, handler: homeworkPatch },
  { method: 'POST', path: '/api/homework/:id/complete', auth: true, handler: homeworkComplete },
  { method: 'POST', path: '/api/homework/:id/flag', auth: true, handler: homeworkFlag },
  { method: 'POST', path: '/api/homework/:id/comments', auth: true, handler: commentsCreate },
  { method: 'GET', path: '/api/attendance', auth: true, handler: attendanceList },
  { method: 'POST', path: '/api/attendance', auth: true, handler: attendanceSave },
  { method: 'GET', path: '/api/progress', auth: true, handler: progressList },
  { method: 'POST', path: '/api/progress', auth: true, handler: progressCreate },
  { method: 'GET', path: '/api/progress/:id', auth: true, handler: progressDetail },
  { method: 'PATCH', path: '/api/progress/:id', auth: true, handler: progressPatch },
  { method: 'GET', path: '/api/meetings', auth: true, handler: meetingsList },
  { method: 'POST', path: '/api/meetings', auth: true, handler: meetingsCreate },
  { method: 'POST', path: '/api/meetings/:id/respond', auth: true, handler: meetingsRespond },
  { method: 'GET', path: '/api/announcements', auth: true, handler: announcementsList },
  { method: 'POST', path: '/api/announcements', auth: true, handler: announcementsCreate },
  { method: 'POST', path: '/api/announcements/:id/acknowledge', auth: true, handler: announcementsAck },
  { method: 'GET', path: '/api/notifications', auth: true, handler: notificationsList },
  { method: 'POST', path: '/api/notifications/read-all', auth: true, handler: notificationsReadAll },
  { method: 'POST', path: '/api/notifications/:id/read', auth: true, handler: notificationsRead },
  { method: 'GET', path: '/api/admin/users', auth: true, handler: adminUsers },
  { method: 'POST', path: '/api/admin/users', auth: true, handler: adminCreateUser },
  { method: 'PATCH', path: '/api/admin/users/:id', auth: true, handler: adminPatchUser },
  { method: 'POST', path: '/api/admin/assignments', auth: true, handler: adminAssign },
  { method: 'DELETE', path: '/api/admin/assignments/:id', auth: true, handler: adminUnassign },
  { method: 'POST', path: '/api/admin/guardian-links', auth: true, handler: adminCreateLink },
  { method: 'PATCH', path: '/api/admin/guardian-links/:id', auth: true, handler: adminPatchLink },
  { method: 'PATCH', path: '/api/admin/settings', auth: true, handler: adminSettings },
  { method: 'PATCH', path: '/api/admin/classes/:id', auth: true, handler: adminPatchClass },
  { method: 'GET', path: '/api/admin/audit', auth: true, handler: adminAudit },
]

function matchRoute(pathname: string, routePath: string): Record<string, string> | null {
  const keys: string[] = []
  const pattern = routePath.replace(/:([A-Za-z]+)/g, (_match, key: string) => {
    keys.push(key)
    return '([^/]+)'
  })
  const found = pathname.match(new RegExp(`^${pattern}$`))
  if (!found) return null
  const params: Record<string, string> = {}
  keys.forEach((key, index) => {
    params[key] = decodeURIComponent(found[index + 1] ?? '')
  })
  return params
}

async function requireActor(request: Request, repo: Repo): Promise<User> {
  const id = request.headers.get('x-demo-user-id')?.trim()
  if (!id) throw new HttpError(401, 'unauthorized', 'Choose a demo profile. Passwords are not used in this demo.')
  const user = await repo.getUser(id)
  if (!user) throw new HttpError(401, 'unauthorized', 'That demo profile does not exist.')
  if (user.status !== 'active') throw new HttpError(403, 'forbidden', 'This demo account is not active.')
  return user
}

export async function handleRequest(request: Request, repo: Repo): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return json({ ok: true }, 204)
  }
  const url = new URL(request.url)
  try {
    const route = routes.find((item) => item.method === request.method && matchRoute(url.pathname, item.path))
    if (!route) throw new HttpError(404, 'not_found', 'That API route does not exist.')
    const params = matchRoute(url.pathname, route.path) ?? {}
    const actor = route.auth ? await requireActor(request, repo) : null
    const data = await route.handler({ request, url, repo, actor, params })
    return json({ data })
  } catch (error) {
    return errorResponse(error)
  }
}
