import type { ClassRoom, GuardianLink, TeacherAssignment, User } from '../../shared/types'
import type { Repo } from './db/repo'
import { HttpError } from './http'

export interface Scope {
  users: User[]
  classes: ClassRoom[]
  assignments: TeacherAssignment[]
  links: GuardianLink[]
}

export async function loadScope(repo: Repo): Promise<Scope> {
  const [users, classes, assignments, links] = await Promise.all([
    repo.listUsers(),
    repo.listClasses(),
    repo.listAssignments(),
    repo.listLinks(),
  ])
  return { users, classes, assignments, links }
}

export function nameOf(scope: Scope, id: string): string {
  return scope.users.find((user) => user.id === id)?.displayName ?? 'Unknown'
}

export function classOf(scope: Scope, id: string | null): ClassRoom | undefined {
  if (!id) return undefined
  return scope.classes.find((room) => room.id === id)
}

export function teaches(scope: Scope, teacherId: string, classId: string): boolean {
  return scope.assignments.some((row) => row.teacherId === teacherId && row.classId === classId)
}

export function activeLinks(scope: Scope, parentId: string): GuardianLink[] {
  return scope.links.filter((link) => link.parentId === parentId && link.status === 'active')
}

export function activeGuardianIds(scope: Scope, studentId: string): string[] {
  return scope.links
    .filter((link) => link.studentId === studentId && link.status === 'active')
    .map((link) => link.parentId)
}

export function studentsInClass(scope: Scope, classId: string): User[] {
  return scope.users.filter((user) => user.role === 'student' && user.status === 'active' && user.classId === classId)
}

export function canReadStudent(actor: User, student: User, scope: Scope): boolean {
  if (student.role !== 'student' || student.status === 'deactivated') return false
  if (actor.role === 'principal') return true
  if (actor.role === 'admin') return false
  if (actor.role === 'student') return actor.id === student.id
  if (actor.role === 'parent') return activeLinks(scope, actor.id).some((link) => link.studentId === student.id)
  if (actor.role === 'teacher') return Boolean(student.classId && teaches(scope, actor.id, student.classId))
  return false
}

export function assertStudent(scope: Scope, studentId: string): User {
  const student = scope.users.find((user) => user.id === studentId)
  if (!student || student.role !== 'student') {
    throw new HttpError(404, 'not_found', 'That student could not be found.')
  }
  return student
}

export function assertCanReadStudent(actor: User, student: User, scope: Scope): void {
  if (!canReadStudent(actor, student, scope)) {
    throw new HttpError(403, 'forbidden', 'You cannot view this student’s records.')
  }
}

export function assertCanWriteAttendance(actor: User, classId: string, scope: Scope): void {
  if (actor.role !== 'teacher' || !teaches(scope, actor.id, classId)) {
    throw new HttpError(403, 'forbidden', 'Only the assigned teacher can change this attendance.')
  }
}

export function canReadThread(actor: User, student: User, scope: Scope): boolean {
  if (actor.role === 'principal' || actor.role === 'admin') return false
  return canReadStudent(actor, student, scope)
}

export function visibleClassIds(actor: User, scope: Scope): string[] | 'all' {
  if (actor.role === 'principal') return 'all'
  if (actor.role === 'teacher') {
    return scope.assignments.filter((row) => row.teacherId === actor.id).map((row) => row.classId)
  }
  if (actor.role === 'student') return actor.classId ? [actor.classId] : []
  if (actor.role === 'parent') {
    const ids = new Set<string>()
    for (const link of activeLinks(scope, actor.id)) {
      const student = scope.users.find((user) => user.id === link.studentId)
      if (student?.classId) ids.add(student.classId)
    }
    return [...ids]
  }
  return []
}

export function canSeeAnnouncement(
  actor: User,
  announcement: { scope: string; classId: string | null },
  scope: Scope,
): boolean {
  if (actor.role === 'principal' || actor.role === 'admin') return true
  if (announcement.scope === 'school') return true
  const classes = visibleClassIds(actor, scope)
  if (classes === 'all') return true
  return Boolean(announcement.classId && classes.includes(announcement.classId))
}
