import type {
  AnnouncementDoc,
  AttendanceDoc,
  MarkDoc,
  AttendanceStatus,
  AuditDoc,
  ClassDoc,
  HomeworkDoc,
  KudosDoc,
  MeetingDoc,
  MessageDoc,
  NoteDoc,
  NoticeDoc,
  ReadDoc,
  SchoolDoc,
  StudentDoc,
  SubmissionDoc,
  UserProfile,
} from '../lib/types'
import { PERSONAS, SCHOOL_ID, SIMULATED } from '../lib/types'

const BOYS = ['Hassan', 'Omar', 'Hamza', 'Zain', 'Usman', 'Fahad', 'Ibrahim', 'Rayan', 'Adeel', 'Daniyal', 'Haris', 'Yousaf', 'Kamran', 'Taimoor', 'Waleed']
const GIRLS = ['Fatima', 'Maryam', 'Noor', 'Mahnoor', 'Emaan', 'Laiba', 'Anaya', 'Inaya', 'Hania', 'Iqra', 'Khadija', 'Mehak', 'Nimra', 'Sadia', 'Uzma']
const LASTS = ['Malik', 'Qureshi', 'Hussain', 'Ahmed', 'Sheikh', 'Butt', 'Farooq', 'Iqbal', 'Chaudhry', 'Dar', 'Mirza', 'Baig', 'Hashmi', 'Javed', 'Tariq']

export interface Bundle {
  school: SchoolDoc
  users: Record<string, UserProfile>
  classes: Record<string, ClassDoc>
  students: Record<string, StudentDoc>
  attendance: Record<string, AttendanceDoc>
  marks: Record<string, MarkDoc>
  homework: Record<string, HomeworkDoc>
  submissions: SubmissionDoc[]
  messages: MessageDoc[]
  notes: Record<string, NoteDoc>
  kudos: Record<string, KudosDoc>
  announcements: Record<string, AnnouncementDoc>
  reads: ReadDoc[]
  meetings: Record<string, MeetingDoc>
  notifications: Record<string, NoticeDoc>
  audit: Record<string, AuditDoc>
  familyBrief: Record<string, {
    schoolId: string
    studentId: string
    fullName: string
    classId: string
    className: string
    room: string
    parentUids: string[]
    todayStatus: string | null
    noteBody: string | null
    noteAt: string | null
    kudosCount: number
    kudosCategory: 'Helpful' | 'Creative' | 'Leadership' | 'Kindness' | null
    kudosLabel: string | null
  }>
  schoolSummary: {
    schoolId: string
    studentCount: number
    classCount: number
    guardianCount: number
    homeworkComplete: number
    homeworkTotal: number
    pendingMeetings: number
    meetings: Record<string, { id: string; title: string; response: string }>
    announcements: Record<string, { id: string; title: string; signedCount: number; audienceCount: number }>
    classes: Record<string, { name: string; today: { present: number; late: number; absent: number; excused: number }; history: Record<string, { present: number; late: number; absent: number; excused: number }> }>
  }
  classSummaries: Record<string, {
    schoolId: string
    classId: string
    name: string
    room: string
    code: string
    marked: boolean
    roster: { id: string; fullName: string }[]
    homework: Record<string, { title: string; subject: string; dueAt: string; completeCount: number; pendingCount: number; flaggedCount: number }>
    notes: { id: string; body: string; createdAt: string }[]
  }>
  diaryCards: Record<string, {
    schoolId: string
    homeworkId: string
    studentId: string
    classId: string
    title: string
    subject: string
    dueAt: string
    state: 'pending' | 'complete' | 'flagged'
    hasImage: boolean
    parentUids: string[]
  }>
  today: string
}

function initials(name: string) {
  return name.split(' ').slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('')
}
function color(name: string) {
  const hues = [210, 168, 262, 330, 24, 142, 198]
  let n = 0
  for (const ch of name) n += ch.charCodeAt(0)
  return `hsl(${hues[n % hues.length]} 62% 42%)`
}
function profile(partial: Omit<UserProfile, 'initials' | 'color' | 'schoolId' | 'active'> & { active?: boolean }): UserProfile {
  return {
    schoolId: SCHOOL_ID,
    active: partial.active ?? true,
    initials: initials(partial.displayName),
    color: color(partial.displayName),
    ...partial,
  }
}
export function karachiToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
export function addDays(ymd: string, days: number) {
  const [year, month, day] = ymd.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}
function weekday(ymd: string) {
  const [year, month, day] = ymd.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}
export function diaryDay(now = new Date()) {
  const today = karachiToday(now)
  return weekday(today) === 0 ? addDays(today, -1) : today
}
function schoolDays(anchor: string, count: number) {
  const days: string[] = []
  let cursor = -1
  while (days.length < count && cursor > -80) {
    const day = addDays(anchor, cursor)
    if (weekday(day) !== 0) days.push(day)
    cursor -= 1
  }
  return days.reverse()
}
function stamp(ymd: string, hour: number, minute = 0) {
  const [year, month, day] = ymd.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day, hour - 5, minute, 0)).toISOString()
}

export interface PersonaUids {
  parveen: string
  imran: string
  tahira: string
  saad: string
  ayesha: string
  sana: string
  bilal: string
  hira: string
  omar: string
  nadia: string
}

export const DEFAULT_UIDS: PersonaUids = {
  parveen: 'uid_parveen',
  imran: 'uid_imran',
  tahira: 'uid_tahira',
  saad: 'uid_saad',
  ayesha: 'uid_ayesha',
  sana: 'uid_sana',
  bilal: 'uid_bilal',
  hira: 'uid_hira',
  omar: 'uid_omar',
  nadia: 'uid_nadia',
}

export const STAFF_ACCOUNTS: { key: keyof Pick<PersonaUids, 'sana' | 'bilal' | 'hira' | 'omar' | 'nadia'>; email: string; displayName: string }[] = [
  { key: 'sana', email: 'sana.iqbal@oakridge.test', displayName: 'Sana Iqbal' },
  { key: 'bilal', email: 'bilal.hussain@oakridge.test', displayName: 'Bilal Hussain' },
  { key: 'hira', email: 'hira.noor@oakridge.test', displayName: 'Hira Noor' },
  { key: 'omar', email: 'omar.farooq@oakridge.test', displayName: 'Omar Farooq' },
  { key: 'nadia', email: 'nadia.rehman@oakridge.test', displayName: 'Nadia Rehman' },
]

export function buildBundle(now = new Date(), ids: PersonaUids = DEFAULT_UIDS): Bundle {
  const today = diaryDay(now)
  const history = schoolDays(today, 18)
  const users: Record<string, UserProfile> = {}
  const classes: Record<string, ClassDoc> = {}
  const students: Record<string, StudentDoc> = {}
  const attendance: Record<string, AttendanceDoc> = {}
  const markDocs: Record<string, MarkDoc> = {}
  const homework: Record<string, HomeworkDoc> = {}
  const submissions: SubmissionDoc[] = []
  const messages: MessageDoc[] = []
  const notes: Record<string, NoteDoc> = {}
  const kudos: Record<string, KudosDoc> = {}
  const announcements: Record<string, AnnouncementDoc> = {}
  const reads: ReadDoc[] = []
  const meetings: Record<string, MeetingDoc> = {}
  const notifications: Record<string, NoticeDoc> = {}
  const audit: Record<string, AuditDoc> = {}

  const staff = [
    [ids.sana, 'Sana Iqbal', 'teacher', 'sana.iqbal@oakridge.test', ['class_5a']],
    [ids.tahira, 'Tahira Malik', 'teacher', 'tahira.malik@oakridge.test', ['class_5b']],
    [ids.bilal, 'Bilal Hussain', 'teacher', 'bilal.hussain@oakridge.test', ['class_6a']],
    [ids.hira, 'Hira Noor', 'teacher', 'hira.noor@oakridge.test', ['class_6b']],
    [ids.omar, 'Omar Farooq', 'teacher', 'omar.farooq@oakridge.test', ['class_7a']],
    [ids.nadia, 'Nadia Rehman', 'teacher', 'nadia.rehman@oakridge.test', ['class_7b']],
    ['uid_danish', 'Danish Raza', 'teacher', 'danish.raza@oakridge.test', ['class_5b', 'class_7a']],
    ['uid_lubna', 'Lubna Shah', 'teacher', 'lubna.shah@oakridge.test', ['class_6a', 'class_6b']],
  ] as const

  users[ids.parveen] = profile({ email: 'parveen.akhtar@oakridge.test', displayName: 'Parveen Akhtar', role: 'principal', classIds: [], childIds: [], childClassIds: [], studentId: null, phone: null })
  users[ids.imran] = profile({ email: 'imran.qureshi@oakridge.test', displayName: 'Imran Qureshi', role: 'admin', classIds: [], childIds: [], childClassIds: [], studentId: null, phone: null })
  users.uid_rabia = profile({ email: 'rabia.nasir@oakridge.test', displayName: 'Rabia Nasir', role: 'admin', classIds: [], childIds: [], childClassIds: [], studentId: null, phone: null })
  for (const [uid, name, role, email, classIds] of staff) {
    users[uid] = profile({ email, displayName: name, role, classIds: [...classIds], childIds: [], childClassIds: [], studentId: null, phone: null })
  }

  const classMeta = [
    ['class_5a', '5-A', '5', 'A', '101', ids.sana],
    ['class_5b', '5-B', '5', 'B', '104', ids.tahira],
    ['class_6a', '6-A', '6', 'A', '112', ids.bilal],
    ['class_6b', '6-B', '6', 'B', '118', ids.hira],
    ['class_7a', '7-A', '7', 'A', '201', ids.omar],
    ['class_7b', '7-B', '7', 'B', '206', ids.nadia],
  ] as const
  for (const [id, code, grade, section, room, lead] of classMeta) {
    classes[id] = { schoolId: SCHOOL_ID, code, name: `Grade ${code}`, grade, section, room, leadTeacherId: lead, teacherIds: [lead] }
  }
  classes.class_5b.teacherIds.push('uid_danish')
  classes.class_7a.teacherIds.push('uid_danish')
  classes.class_6a.teacherIds.push('uid_lubna')
  classes.class_6b.teacherIds.push('uid_lubna')

  const byClass: Record<string, string[]> = {}
  for (const [classId] of classMeta) {
    byClass[classId] = []
    for (let roll = 1; roll <= 12; roll += 1) {
      const id = classId === 'class_5b' && roll === 1 ? 'stu_saad' : classId === 'class_7a' && roll === 1 ? 'stu_zara' : classId === 'class_5b' && roll === 2 ? 'stu_ali' : `stu_${classId}_${roll}`
      const girl = roll % 2 === 0
      const fullName = id === 'stu_saad' ? 'Saad Khan' : id === 'stu_zara' ? 'Zara Siddiqui' : id === 'stu_ali' ? 'Ali Raza' : `${girl ? GIRLS[(roll + classId.length) % GIRLS.length] : BOYS[(roll + classId.length) % BOYS.length]} ${LASTS[(roll * 3 + classId.length) % LASTS.length]}`
      const parentUid = id === 'stu_saad' || id === 'stu_zara' ? ids.ayesha : `uid_parent_${id}`
      students[id] = { schoolId: SCHOOL_ID, studentCode: `OK-${classId.slice(-2).toUpperCase()}-${String(roll).padStart(2, '0')}`, fullName, classId, rollNo: roll, parentUids: [parentUid], userId: id === 'stu_saad' ? ids.saad : null }
      byClass[classId].push(id)
      if (parentUid !== ids.ayesha) {
        users[parentUid] = profile({
          email: `${id}@family.test`,
          displayName: `Parent of ${fullName.split(' ')[0]}`,
          role: 'parent',
          classIds: [],
          childIds: [id],
          childClassIds: [classId],
          studentId: null,
          phone: null,
        })
      }
    }
  }
  users[ids.ayesha] = profile({
    email: 'ayesha.siddiqui@oakridge.test',
    displayName: 'Ayesha Siddiqui',
    role: 'parent',
    classIds: [],
    childIds: ['stu_saad', 'stu_zara'],
    childClassIds: ['class_5b', 'class_7a'],
    studentId: null,
    phone: null,
  })
  users[ids.saad] = profile({
    email: 'saad.khan@oakridge.test',
    displayName: 'Saad Khan',
    role: 'student',
    classIds: ['class_5b'],
    childIds: [],
    childClassIds: [],
    studentId: 'stu_saad',
    phone: null,
  })

  const statusFor = (classId: string, studentId: string, index: number): AttendanceStatus => {
    if (studentId === 'stu_ali' && index % 5 === 0) return 'absent'
    if ((studentId.endsWith('_3') || studentId === 'stu_saad') && index % 4 === 0) return 'late'
    if ((classId.length + index) % 17 === 0) return 'excused'
    if ((index + studentId.length) % 23 === 0) return 'absent'
    return 'present'
  }
  for (const [classId] of classMeta) {
    for (const day of history) {
      const marks: AttendanceDoc['marks'] = {}
      byClass[classId].forEach((studentId, index) => {
        const status = statusFor(classId, studentId, index + day.charCodeAt(9))
        marks[studentId] = { status, note: status === 'late' ? 'Arrived after the bell.' : status === 'absent' ? 'Unexcused.' : '' }
      })
      attendance[`${day}_${classId}`] = {
        schoolId: SCHOOL_ID,
        classId,
        date: day,
        marks,
        recordedBy: classes[classId].leadTeacherId,
        importBatch: true,
      }
      for (const [studentId, mark] of Object.entries(marks)) {
        markDocs[`${day}_${studentId}`] = { schoolId: SCHOOL_ID, classId, studentId, date: day, status: mark.status, note: mark.note, recordedBy: classes[classId].leadTeacherId }
      }
    }
    if (classId !== 'class_5b') {
      const todayMarks: AttendanceDoc['marks'] = {}
      for (const studentId of byClass[classId]) todayMarks[studentId] = { status: 'present', note: '' }
      attendance[`${today}_${classId}`] = { schoolId: SCHOOL_ID, classId, date: today, marks: todayMarks, recordedBy: classes[classId].leadTeacherId, importBatch: true }
      for (const [studentId, mark] of Object.entries(todayMarks)) {
        markDocs[`${today}_${studentId}`] = { schoolId: SCHOOL_ID, classId, studentId, date: today, status: mark.status, note: mark.note, recordedBy: classes[classId].leadTeacherId }
      }
    }
  }

  const subjects = ['Mathematics', 'English', 'Science', 'Urdu', 'Social Studies', 'Islamiat']
  const titles = ['Practice set', 'Reading journal', 'Lab note', 'Paragraph writing', 'Map work', 'Short quiz']
  classMeta.forEach(([classId, , , , , teacherId], classIndex) => {
    for (let n = 0; n < 3; n += 1) {
      const id = classId === 'class_5b' && n === 0 ? 'hw_fractions' : `hw_${classId}_${n}`
      const subject = classId === 'class_5b' && n === 0 ? 'Mathematics' : subjects[(classIndex + n) % subjects.length]
      const dueOffset = n === 0 ? 2 : n === 1 ? 4 : -2
      const dueDay = addDays(karachiToday(now), dueOffset)
      let pendingCount = 0
      let completeCount = 0
      for (const studentId of byClass[classId]) {
        const pending = id === 'hw_fractions' && (studentId === 'stu_saad' || studentId === 'stu_ali')
        const overdue = dueOffset < 0 && studentId.endsWith('2')
        const state = pending || overdue ? 'pending' : 'complete'
        if (state === 'pending') pendingCount += 1
        else completeCount += 1
        submissions.push({
          homeworkId: id,
          studentId,
          state,
          completedAt: state === 'pending' ? null : stamp(addDays(today, -1), 18, 0),
          flagReason: null,
          importBatch: true,
        })
      }
      homework[id] = {
        schoolId: SCHOOL_ID,
        classId,
        teacherId,
        subject,
        title: id === 'hw_fractions' ? 'Fractions & decimals practice' : `${titles[n]} · ${subject}`,
        instructions: id === 'hw_fractions'
          ? 'Complete exercises 1–12. Show every simplification step in your notebook and upload a photo if you can.'
          : `Finish the ${subject.toLowerCase()} task in your diary and bring it to the next lesson.`,
        dueAt: stamp(dueDay, 18, 0),
        hasImage: false,
        pendingCount,
        completeCount,
        flaggedCount: 0,
        createdAt: stamp(addDays(today, -4), 9, 0),
        importBatch: true,
      }
    }
  })
  messages.push(
    { homeworkId: 'hw_fractions', studentId: 'stu_saad', authorId: ids.saad, body: 'Miss Tahira, should I simplify before converting the mixed numbers?', createdAt: stamp(addDays(today, -1), 16, 10), importBatch: true },
    { homeworkId: 'hw_fractions', studentId: 'stu_saad', authorId: ids.tahira, body: 'Simplify after you write the mixed number as an improper fraction, Saad. Show both steps.', createdAt: stamp(addDays(today, -1), 17, 5), importBatch: true },
  )

  notes.note_saad = { schoolId: SCHOOL_ID, studentId: 'stu_saad', classId: 'class_5b', teacherId: ids.tahira, subject: 'Mathematics', body: 'Saad explains fraction steps clearly to his partner. Keep the evening practice short and steady.', createdAt: stamp(addDays(today, -2), 14, 0), importBatch: true }
  notes.note_zara = { schoolId: SCHOOL_ID, studentId: 'stu_zara', classId: 'class_7a', teacherId: ids.omar, subject: 'English', body: 'Zara’s last paragraph had a strong opening. She is ready for a longer response next week.', createdAt: stamp(addDays(today, -3), 11, 30), importBatch: true }
  notes.note_ali = { schoolId: SCHOOL_ID, studentId: 'stu_ali', classId: 'class_5b', teacherId: ids.tahira, subject: 'Science', body: 'Ali helped set up the magnets station and waited his turn. A kind, quiet contribution.', createdAt: stamp(addDays(today, -4), 12, 0), importBatch: true }

  kudos.kudo_saad = { schoolId: SCHOOL_ID, studentId: 'stu_saad', classId: 'class_5b', teacherId: ids.tahira, category: 'Leadership', note: 'Helped three classmates start the fraction diagram.', createdAt: stamp(addDays(today, -1), 10, 20), importBatch: true }
  kudos.kudo_zara = { schoolId: SCHOOL_ID, studentId: 'stu_zara', classId: 'class_7a', teacherId: ids.omar, category: 'Creative', note: 'A vivid opening line in the journal.', createdAt: stamp(addDays(today, -2), 9, 40), importBatch: true }
  let kudosN = 0
  for (const studentId of Object.keys(students)) {
    if (kudosN > 18 || studentId === 'stu_saad' || studentId === 'stu_zara') continue
    if (kudosN % 4 !== 0) { kudosN += 1; continue }
    const student = students[studentId]
    kudos[`kudo_${studentId}`] = { schoolId: SCHOOL_ID, studentId, classId: student.classId, teacherId: classes[student.classId].leadTeacherId, category: 'Kindness', note: 'A thoughtful moment in class this week.', createdAt: stamp(addDays(today, -2), 13, 0), importBatch: true }
    kudosN += 1
  }

  for (const [id, roster] of Object.entries(byClass)) classes[id].studentCount = roster.length
  const guardianCount = Object.values(users).filter((user) => user.role === 'parent').length

  announcements.ann_trip = {
    schoolId: SCHOOL_ID, scope: 'school', classId: null, authorId: ids.parveen, requiresAck: true,
    title: 'Midterm timetable and hall rules',
    body: 'Midterms for Grades 5–7 start next month. Guardians are asked to acknowledge that they have read the timetable and the calculator rules. This receipt is stored in the diary only. It is not a legal e-sign service.',
    createdAt: stamp(addDays(today, -1), 8, 30), signedCount: 0, audienceCount: guardianCount, importBatch: true,
  }
  announcements.ann_sports = {
    schoolId: SCHOOL_ID, scope: 'school', classId: null, authorId: ids.parveen, requiresAck: false,
    title: 'Sports day on the south field',
    body: 'Heats begin at 9:00. Families are welcome. Bring a hat and water. No ticket is required.',
    createdAt: stamp(addDays(today, -5), 12, 0), signedCount: 0, audienceCount: guardianCount, importBatch: true,
  }
  announcements.ann_5b = {
    schoolId: SCHOOL_ID, scope: 'class', classId: 'class_5b', authorId: ids.tahira, requiresAck: false,
    title: 'Grade 5-B library returns',
    body: 'Please return or renew borrowed books before the desk closes tomorrow.',
    createdAt: stamp(addDays(today, -1), 13, 15), signedCount: 0, audienceCount: byClass.class_5b.length, importBatch: true,
  }
  meetings.meet_saad = {
    schoolId: SCHOOL_ID, classId: 'class_5b', title: 'Mid-term check-in for Saad', studentId: 'stu_saad', parentId: ids.ayesha, teacherId: ids.tahira, scheduledBy: ids.parveen,
    startsAt: stamp(addDays(today, 3), 15, 15), endsAt: stamp(addDays(today, 3), 15, 30), location: 'Room 104', agenda: 'Look at Saad’s fraction work and one goal for home.', response: 'pending', updatedAt: stamp(addDays(today, -1), 9, 0), importBatch: true,
  }
  meetings.meet_zara = {
    schoolId: SCHOOL_ID, classId: 'class_7a', title: 'English check-in for Zara', studentId: 'stu_zara', parentId: ids.ayesha, teacherId: ids.omar, scheduledBy: ids.parveen,
    startsAt: stamp(addDays(today, 5), 14, 0), endsAt: stamp(addDays(today, 5), 14, 15), location: 'Room 201', agenda: 'Share Zara’s journal progress.', response: 'accepted', updatedAt: stamp(addDays(today, -2), 16, 0), importBatch: true,
  }

  const notify = (id: string, doc: NoticeDoc, fromUid: string) => { notifications[id] = { ...doc, fromUid } }
  notify('n_ayesha_sign', { schoolId: SCHOOL_ID, uid: ids.ayesha, kind: 'circular', priority: 'action', title: 'Circular: Midterm timetable', body: `Please acknowledge the midterm timetable. ${SIMULATED}`, href: '/circulars', readAt: null, deliveryLabel: SIMULATED, createdAt: stamp(addDays(today, -1), 8, 35) }, ids.parveen)
  notify('n_ayesha_meet', { schoolId: SCHOOL_ID, uid: ids.ayesha, kind: 'meeting', priority: 'action', title: 'Meeting: Mid-term check-in for Saad', body: `Accept or decline in Meetings. ${SIMULATED}`, href: '/meetings', readAt: null, deliveryLabel: SIMULATED, createdAt: stamp(addDays(today, -1), 9, 5) }, ids.parveen)
  notify('n_saad_reply', { schoolId: SCHOOL_ID, uid: ids.saad, classId: 'class_5b', priority: 'fyi', title: 'Ms. Tahira replied', body: `Simplify after the improper fraction. ${SIMULATED}`, href: '/homework/hw_fractions', readAt: null, deliveryLabel: SIMULATED, createdAt: stamp(addDays(today, -1), 17, 6) }, ids.tahira)
  notify('n_tahira_q', { schoolId: SCHOOL_ID, uid: ids.tahira, classId: 'class_5b', kind: 'question', priority: 'action', title: 'Question from Saad Khan', body: `A private question on fractions. ${SIMULATED}`, href: '/homework/hw_fractions?student=stu_saad', readAt: null, deliveryLabel: SIMULATED, createdAt: stamp(addDays(today, -1), 16, 12) }, ids.saad)
  notify('n_parveen_fyi', { schoolId: SCHOOL_ID, uid: ids.parveen, kind: 'fyi', priority: 'fyi', title: 'Sports day notice is live', body: `Families can read it in Circulars. ${SIMULATED}`, href: '/circulars', readAt: stamp(today, 8, 0), deliveryLabel: SIMULATED, createdAt: stamp(addDays(today, -5), 12, 5) }, ids.parveen)
  notify('n_imran_fyi', { schoolId: SCHOOL_ID, uid: ids.imran, kind: 'fyi', priority: 'fyi', title: 'Demo roster is loaded', body: `You can replace it from Excel or reset it from this console. ${SIMULATED}`, href: '/admin', readAt: null, deliveryLabel: SIMULATED, createdAt: stamp(today, 7, 30) }, ids.parveen)

  audit.audit_seed = { schoolId: SCHOOL_ID, actorId: ids.imran, action: 'demo.seed', detail: 'Fictional Oakridge roster loaded. No external messages were sent.', createdAt: stamp(today, 7, 0) }

  const familyBrief: Record<string, {
    schoolId: string
    studentId: string
    fullName: string
    classId: string
    className: string
    room: string
    parentUids: string[]
    todayStatus: string | null
    noteBody: string | null
    noteAt: string | null
    kudosCount: number
    kudosCategory: 'Helpful' | 'Creative' | 'Leadership' | 'Kindness' | null
    kudosLabel: string | null
  }> = {}
  const diaryCards: Record<string, {
    schoolId: string
    homeworkId: string
    studentId: string
    classId: string
    title: string
    subject: string
    dueAt: string
    state: 'pending' | 'complete' | 'flagged'
    hasImage: boolean
    parentUids: string[]
  }> = {}
  for (const [studentId, student] of Object.entries(students)) {
    const room = classes[student.classId]
    const note = Object.values(notes).find((item) => item.studentId === studentId)
    const stars = Object.values(kudos).filter((item) => item.studentId === studentId)
    familyBrief[studentId] = {
      schoolId: SCHOOL_ID,
      studentId,
      fullName: student.fullName,
      classId: student.classId,
      className: room?.name ?? student.classId,
      room: room?.room ?? '',
      parentUids: student.parentUids,
      todayStatus: markDocs[`${today}_${studentId}`]?.status ?? null,
      noteBody: note?.body ?? null,
      noteAt: note?.createdAt ?? null,
      kudosCount: stars.length,
      kudosCategory: stars[0]?.category ?? null,
      kudosLabel: stars[0]?.note ?? null,
    }
  }
  const classSummaries: Record<string, {
    schoolId: string
    classId: string
    name: string
    room: string
    code: string
    marked: boolean
    roster: { id: string; fullName: string }[]
    homework: Record<string, { title: string; subject: string; dueAt: string; completeCount: number; pendingCount: number; flaggedCount: number }>
    notes: { id: string; body: string; createdAt: string }[]
  }> = {}
  const pulse: Record<string, {
    name: string
    today: { present: number; late: number; absent: number; excused: number }
    history: Record<string, { present: number; late: number; absent: number; excused: number }>
  }> = {}
  const tallyMarks = (marks: Record<string, { status: string }> = {}) => {
    const counts = { present: 0, late: 0, absent: 0, excused: 0 }
    for (const mark of Object.values(marks)) {
      if (mark.status in counts) counts[mark.status as keyof typeof counts] += 1
    }
    return counts
  }
  for (const [classId, room] of Object.entries(classes)) {
    const roster = Object.entries(students).filter(([, student]) => student.classId === classId).map(([id, student]) => ({ id, fullName: student.fullName }))
    const homeworkMap: Record<string, { title: string; subject: string; dueAt: string; completeCount: number; pendingCount: number; flaggedCount: number }> = {}
    for (const [id, item] of Object.entries(homework)) {
      if (item.classId !== classId) continue
      homeworkMap[id] = { title: item.title, subject: item.subject, dueAt: item.dueAt, completeCount: item.completeCount ?? 0, pendingCount: item.pendingCount ?? 0, flaggedCount: item.flaggedCount ?? 0 }
    }
    classSummaries[classId] = {
      schoolId: SCHOOL_ID, classId, name: room.name, room: room.room, code: room.code,
      marked: Boolean(attendance[`${today}_${classId}`]),
      roster, homework: homeworkMap,
      notes: Object.entries(notes).filter(([, note]) => note.classId === classId).slice(0, 3).map(([id, note]) => ({ id, body: note.body, createdAt: note.createdAt })),
    }
    const history: Record<string, { present: number; late: number; absent: number; excused: number }> = {}
    for (const row of Object.values(attendance)) {
      if (row.classId !== classId) continue
      history[row.date] = tallyMarks(row.marks)
    }
    pulse[classId] = {
      name: room.name,
      today: history[today] ?? { present: 0, late: 0, absent: 0, excused: 0 },
      history,
    }
  }
  const schoolSummary = {
    schoolId: SCHOOL_ID,
    studentCount: Object.keys(students).length,
    classCount: Object.keys(classes).length,
    guardianCount,
    homeworkComplete: Object.values(homework).reduce((sum, item) => sum + (item.completeCount ?? 0), 0),
    homeworkTotal: Object.values(homework).reduce((sum, item) => sum + (item.completeCount ?? 0) + (item.pendingCount ?? 0) + (item.flaggedCount ?? 0), 0),
    pendingMeetings: Object.values(meetings).filter((meeting) => meeting.response === 'pending').length,
    meetings: Object.fromEntries(Object.entries(meetings).map(([id, meeting]) => [id, { id, title: meeting.title, response: meeting.response }])),
    announcements: Object.fromEntries(Object.entries(announcements).map(([id, item]) => [id, { id, title: item.title, signedCount: item.signedCount ?? 0, audienceCount: item.audienceCount ?? 0 }])),
    classes: pulse,
  }

  for (const submission of submissions) {
    const item = homework[submission.homeworkId]
    if (!item) continue
    diaryCards[`${submission.homeworkId}_${submission.studentId}`] = {
      schoolId: SCHOOL_ID,
      homeworkId: submission.homeworkId,
      studentId: submission.studentId,
      classId: item.classId,
      title: item.title,
      subject: item.subject,
      dueAt: item.dueAt,
      state: submission.state,
      hasImage: Boolean(item.hasImage),
      parentUids: students[submission.studentId]?.parentUids ?? [],
    }
  }

  return {
    school: {
      name: 'Oakridge Academy', academicYear: '2026–27', term: 'Term 2', city: 'Lahore',
      studentCount: Object.keys(students).length,
      guardianCount,
      peopleCount: Object.keys(users).length,
      inactiveCount: 0,
    },
    users, classes, students, attendance, marks: markDocs, homework, submissions, messages, notes, kudos, announcements, reads, meetings,     notifications, audit, familyBrief, diaryCards, schoolSummary, classSummaries, today,
  }
}

export const personaByRole = Object.fromEntries(PERSONAS.map((persona) => [persona.role, persona]))
