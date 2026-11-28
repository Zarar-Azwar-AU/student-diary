import { z } from 'zod'
import { ALLOWED_IMAGE_MIME, MAX_IMAGE_BYTES, type AllowedImageMime } from '../../shared/constants'
import { HttpError } from './http'

export const roleSchema = z.enum(['principal', 'admin', 'teacher', 'student', 'parent'])
export const attendanceStatusSchema = z.enum(['present', 'absent', 'late', 'excused'])

export const homeworkCreateSchema = z.object({
  classId: z.string().min(1),
  subject: z.string().trim().min(2).max(80),
  title: z.string().trim().min(3).max(140),
  instructions: z.string().trim().min(10).max(5000),
  dueAt: z.string().datetime(),
  lifecycle: z.enum(['published', 'draft']).default('published'),
  imageDataUrl: z.string().nullable().optional(),
  imageName: z.string().trim().max(120).optional(),
})

export const homeworkPatchSchema = homeworkCreateSchema.partial().extend({
  lifecycle: z.enum(['published', 'draft', 'archived']).optional(),
})

export const commentSchema = z.object({
  studentId: z.string().min(1),
  body: z.string().trim().min(2).max(2000),
})

export const flagSchema = z.object({
  studentId: z.string().min(1),
  reason: z.string().trim().min(3).max(500),
})

export const attendanceSaveSchema = z.object({
  classId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a YYYY-MM-DD date.'),
  records: z
    .array(
      z.object({
        studentId: z.string().min(1),
        status: attendanceStatusSchema,
        note: z.string().trim().max(500).nullable().optional(),
      }),
    )
    .min(1)
    .max(200),
})

export const progressCreateSchema = z.object({
  studentId: z.string().min(1),
  subject: z.string().trim().min(2).max(80),
  body: z.string().trim().min(10).max(4000),
})

export const progressPatchSchema = z.object({
  subject: z.string().trim().min(2).max(80).optional(),
  body: z.string().trim().min(10).max(4000).optional(),
})

export const meetingCreateSchema = z.object({
  title: z.string().trim().min(3).max(140),
  studentId: z.string().min(1),
  parentId: z.string().min(1),
  teacherId: z.string().min(1),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  location: z.string().trim().min(2).max(120),
  agenda: z.string().trim().min(3).max(2000),
})

export const meetingRespondSchema = z.object({
  decision: z.enum(['accepted', 'declined']),
})

export const announcementCreateSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(10).max(5000),
  scope: z.enum(['school', 'class']),
  classId: z.string().min(1).nullable().optional(),
  requiresAck: z.boolean().optional(),
})

export const acknowledgeSchema = z.object({
  studentId: z.string().min(1),
  signedName: z.string().trim().min(3).max(120),
  acceptedClauses: z.tuple([z.literal(true), z.literal(true), z.literal(true)]),
})

export const userCreateSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  role: roleSchema,
  classId: z.string().min(1).nullable().optional(),
  status: z.enum(['active', 'pending']).optional(),
})

export const userPatchSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  status: z.enum(['active', 'deactivated', 'pending']).optional(),
  classId: z.string().min(1).nullable().optional(),
})

export const assignmentSchema = z.object({
  teacherId: z.string().min(1),
  classId: z.string().min(1),
  isLead: z.boolean().optional(),
})

export const linkCreateSchema = z.object({
  parentId: z.string().min(1),
  studentId: z.string().min(1),
  relationship: z.string().trim().min(2).max(40),
  status: z.enum(['active', 'needs_review']).optional(),
})

export const linkPatchSchema = z.object({
  status: z.enum(['active', 'needs_review']),
  relationship: z.string().trim().min(2).max(40).optional(),
})

export const settingsPatchSchema = z.object({
  schoolName: z.string().trim().min(2).max(120).optional(),
  academicYear: z.string().trim().min(4).max(40).optional(),
  termLabel: z.string().trim().min(2).max(40).optional(),
})

export const classPatchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  room: z.string().trim().min(1).max(40).optional(),
  gradeLabel: z.string().trim().min(2).max(40).optional(),
})

export const preferencesSchema = z.object({
  timeStyle: z.enum(['short', 'medium', 'long']),
})

export interface ParsedImage {
  dataUrl: string
  mime: AllowedImageMime
  bytes: number
  name: string
}

export function parseOptionalImage(
  dataUrl: string | null | undefined,
  name?: string,
): ParsedImage | null | undefined {
  if (dataUrl === undefined) return undefined
  if (dataUrl === null || dataUrl === '') return null
  const match = /^data:(image\/(?:jpeg|png|gif|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl)
  if (!match) {
    throw new HttpError(400, 'validation', 'Attach a JPG, PNG, GIF, or WEBP image, or remove the file.')
  }
  const mime = match[1] as AllowedImageMime
  if (!ALLOWED_IMAGE_MIME.includes(mime)) {
    throw new HttpError(400, 'validation', 'Attach a JPG, PNG, GIF, or WEBP image.')
  }
  const binary = atob(match[2])
  if (binary.length > MAX_IMAGE_BYTES) {
    throw new HttpError(400, 'validation', 'Images must be 1 MB or smaller.')
  }
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  if (!magicOk(mime, bytes)) {
    throw new HttpError(400, 'validation', 'The file contents do not match the image type.')
  }
  return {
    dataUrl,
    mime,
    bytes: bytes.byteLength,
    name: (name?.trim() || 'worksheet').slice(0, 120),
  }
}

function magicOk(mime: AllowedImageMime, bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false
  if (mime === 'image/png') return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
  if (mime === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8
  if (mime === 'image/gif') return bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46
  return (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  )
}

export function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter((part) => /^[A-Za-z]/.test(part))
  const letters = parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '')
  return letters.join('') || 'NA'
}
