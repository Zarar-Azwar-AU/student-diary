import { useMemo, useState } from 'react'
import { deleteApp, initializeApp, getApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import { doc, increment, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { audit } from '../lib/actions'
import { db } from '../lib/firebase'
import { useSchool } from '../lib/school'
import { useSession } from '../lib/session'
import { SIMULATED } from '../lib/types'
import { withTimeout, writeError } from '../lib/write'
import { Card, useToast } from '../components/ui'

const TEMPLATES = ['classes', 'teachers', 'students', 'parents', 'attendance'] as const
type ImportType = typeof TEMPLATES[number]

const REQUIRED: Record<ImportType, string[]> = {
  classes: ['class_code', 'grade', 'section'],
  teachers: ['teacher_email', 'full_name'],
  students: ['student_id', 'full_name', 'class_code'],
  parents: ['parent_email', 'full_name', 'student_ids'],
  attendance: ['date', 'student_id', 'status'],
}

export function ImportWizard() {
  const school = useSchool()
  const { uid } = useSession()
  const toast = useToast()
  const [step, setStep] = useState(0)
  const [type, setType] = useState<ImportType>('students')
  const [headers, setHeaders] = useState<string[]>([])
  const [rows, setRows] = useState<Record<string, string>[]>([])
  const [map, setMap] = useState<Record<string, string>>({})
  const [createLogins, setCreateLogins] = useState(false)
  const [progress, setProgress] = useState(0)
  const [fileError, setFileError] = useState('')
  const [importing, setImporting] = useState(false)

  async function download(kind: 'csv' | 'xlsx') {
    const columns = [...REQUIRED[type], type === 'classes' ? 'room' : type === 'students' ? 'roll_no' : 'note'].filter(Boolean)
    const sample = [Object.fromEntries(columns.map((column) => [column, column === 'status' ? 'P' : column.includes('email') ? 'new.person@oakridge.test' : column === 'date' ? '2026-11-20' : 'sample']))]
    if (kind === 'csv') {
      const csv = [columns.join(','), columns.map((column) => sample[0][column]).join(',')].join('\n')
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${type}-template.csv`
      link.click()
      URL.revokeObjectURL(url)
      return
    }
    const XLSX = await import('xlsx')
    const sheet = XLSX.utils.json_to_sheet(sample)
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book, sheet, type)
    XLSX.writeFile(book, `${type}-template.xlsx`)
  }

  function ingest(file: File) {
    setFileError('')
    if (!/\.(csv|xlsx|xls)$/i.test(file.name)) { setFileError('That file is not a spreadsheet. Upload a CSV or Excel file.'); return }
    if (file.size > 5 * 1024 * 1024) { setFileError('Files must be 5 MB or smaller.'); return }
    const reader = new FileReader()
    reader.onload = () => {
      void import('xlsx').then((XLSX) => {
        try {
          const book = XLSX.read(reader.result, { type: 'array' })
          const sheet = book.Sheets[book.SheetNames[0]]
          if (!sheet) { setFileError('That file is not a spreadsheet.'); return }
          const json = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { defval: '', raw: false })
          if (json.length === 0) { setFileError('That spreadsheet has no data rows.'); setRows([]); setStep(1); return }
          const keys = Object.keys(json[0] ?? {})
          setHeaders(keys)
          setRows(json)
          const next: Record<string, string> = {}
          for (const required of REQUIRED[type]) {
            next[required] = keys.find((key) => key.toLowerCase().replace(/[^a-z0-9]+/g, '_') === required) ?? keys.find((key) => key.toLowerCase().replace(/\s+/g, '_') === required) ?? ''
          }
          setMap(next)
          setStep(2)
        } catch {
          setFileError('That file is not a spreadsheet.')
        }
      }).catch(() => setFileError('That file is not a spreadsheet.'))
    }
    reader.readAsArrayBuffer(file)
  }

  const preview = useMemo(() => {
    const seen = new Set<string>()
    return rows.map((row, index) => {
      const errors: Record<string, string> = {}
      const valueOf = (field: string) => String(row[map[field] || field] ?? '').trim()
      for (const field of REQUIRED[type]) {
        const value = valueOf(field)
        if (!value) errors[field] = 'Required'
        if (field.includes('email') && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors[field] = 'Invalid email'
        if (field === 'date' && value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) errors[field] = 'Use YYYY-MM-DD'
        if (field === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
          const [year, month, day] = value.split('-').map(Number)
          const parsed = new Date(Date.UTC(year, month - 1, day))
          if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) errors[field] = 'Impossible date'
        }
        if (field === 'status' && value && !['P', 'A', 'L', 'E'].includes(value.toUpperCase())) errors[field] = 'Use P, A, L, or E'
        if (field === 'class_code' && value && !school.classes.some((room) => room.code === value) && type !== 'classes') errors[field] = 'Unknown class'
        if (field === 'student_id' && type === 'attendance' && value && !school.students.some((student) => student.id === value || student.studentCode === value)) errors[field] = 'Unknown student'
        if ((field === 'student_id' || field.includes('email')) && value) {
          const key = `${field}:${value.toLowerCase()}`
          if (seen.has(key)) errors[field] = 'Duplicate in this file'
          seen.add(key)
        }
      }
      const roll = String(row[map.roll_no || 'roll_no'] ?? '').trim()
      if (type === 'students' && roll && !/^\d+$/.test(roll)) errors.roll_no = 'Roll number must be a number'
      const linked = valueOf('student_ids')
      if (type === 'parents' && linked) {
        const unknown = linked.split(';').map((item) => item.trim()).filter(Boolean).filter((code) => !school.students.some((student) => student.id === code || student.studentCode === code))
        if (unknown.length) errors.student_ids = 'Unknown student'
      }
      return { index, errors, valid: Object.keys(errors).length === 0 }
    })
  }, [rows, map, type, school.classes, school.students])

  async function commit() {
    if (!uid || importing) return
    const valid = rows.filter((_, index) => preview[index]?.valid)
    if (valid.length === 0) { toast('Nothing valid to import.'); return }
    if (type === 'attendance') {
      toast(`${valid.length} attendance rows checked. Attendance stays with the class teacher, so nothing was written.`)
      setStep(3)
      return
    }
    setImporting(true)
    setFileError('')
    setProgress(8)
    const skipped: string[] = []
    try {
      await withTimeout((async () => {
        const batch = writeBatch(db)
        let count = 0
        for (const row of valid) {
          const value = (field: string) => String(row[map[field] || field] ?? '').trim()
          if (type === 'classes') {
            const code = value('class_code')
            const id = `class_${code.toLowerCase().replace(/[^a-z0-9]+/g, '')}`
            const teacher = school.users.find((user) => user.email.toLowerCase() === String(row.class_teacher_email ?? '').trim().toLowerCase())
            batch.set(doc(db, 'classes', id), { schoolId: 'oakridge', code, name: `Grade ${code}`, grade: value('grade'), section: value('section'), room: value('room') || 'TBD', leadTeacherId: teacher?.id ?? '', teacherIds: teacher ? [teacher.id] : [], importBatch: true })
            count += 1
          } else if (type === 'students') {
            const room = school.classes.find((item) => item.code === value('class_code'))
            batch.set(doc(db, 'students', value('student_id')), { schoolId: 'oakridge', studentCode: value('student_id'), fullName: value('full_name'), classId: room?.id ?? '', rollNo: Number(value('roll_no') || 0), parentUids: [], userId: null, importBatch: true })
            count += 1
          }
        }
        if (type === 'classes' || type === 'students') {
          await batch.commit()
          await updateDoc(doc(db, 'schoolSummary', 'oakridge'), type === 'classes' ? { classCount: increment(count) } : { studentCount: increment(count) }).catch(() => undefined)
        }
        if (type === 'teachers' || type === 'parents') {
          for (const row of valid) {
            const value = (field: string) => String(row[map[field] || field] ?? '').trim()
            const email = value(type === 'teachers' ? 'teacher_email' : 'parent_email')
            const known = school.users.find((user) => user.email.toLowerCase() === email.toLowerCase() && !user.id.startsWith('uid_') && !user.id.startsWith('import_'))
            let id = known?.id ?? ''
            if (!id && createLogins) {
              const secondary = initializeApp(getApp().options, `import-${Date.now()}-${count}`)
              const secondaryAuth = getAuth(secondary)
              try {
                if (import.meta.env.VITE_USE_EMULATORS === 'true') connectAuthEmulator(secondaryAuth, 'http://127.0.0.1:9099', { disableWarnings: true })
                try {
                  const cred = await createUserWithEmailAndPassword(secondaryAuth, email, 'OakridgeDemo!26')
                  id = cred.user.uid
                } catch (error) {
                  const code = typeof error === 'object' && error && 'code' in error ? String((error as { code: string }).code) : ''
                  if (code !== 'auth/email-already-in-use') throw error
                  const cred = await signInWithEmailAndPassword(secondaryAuth, email, 'OakridgeDemo!26')
                  id = cred.user.uid
                }
              } catch {
                skipped.push(`${email}: that login already exists and could not be matched, so the row was skipped.`)
              } finally {
                await deleteApp(secondary).catch(() => undefined)
              }
            } else if (!id) {
              skipped.push(`${email}: skipped. Tick “Create demo logins” to add someone who does not already have a diary login.`)
            }
            if (!id) continue
            const codes = String(row.class_codes ?? '').split(';').map((item) => item.trim()).filter(Boolean)
            const classIds = codes.map((code) => school.classes.find((room) => room.code === code)?.id).filter((item): item is string => Boolean(item))
            const childCodes = value('student_ids').split(';').map((item) => item.trim()).filter(Boolean)
            const children = childCodes.map((code) => school.students.find((student) => student.studentCode === code || student.id === code)).filter((item): item is NonNullable<typeof item> => Boolean(item))
            await setDoc(doc(db, 'users', id), {
              email, displayName: value('full_name'), role: type === 'teachers' ? 'teacher' : 'parent', initials: 'IM', color: '#2563EB', schoolId: 'oakridge', active: true,
              classIds, childIds: children.map((student) => student.id), childClassIds: [...new Set(children.map((student) => student.classId))], studentId: null, phone: null,
            })
            if (type === 'parents') {
              for (const student of children) await updateDoc(doc(db, 'students', student.id), { parentUids: [...new Set([...student.parentUids, id])] })
            }
            if (type === 'teachers') {
              for (const roomId of classIds) {
                const room = school.classes.find((item) => item.id === roomId)
                if (room) await updateDoc(doc(db, 'classes', room.id), { leadTeacherId: id, teacherIds: [...new Set([...room.teacherIds, id])] })
              }
            }
            count += 1
          }
        }
        if (count > 0) await audit(uid, 'bulk_import', `${type}: ${count} rows. ${SIMULATED}`)
        setProgress(100)
        toast(skipped.length ? `${count} ${type} rows imported. ${skipped.length} skipped.` : `${count} ${type} rows imported.`)
        if (skipped.length) setFileError(skipped.join(' '))
        school.refresh()
        setStep(3)
      })())
    } catch (reason) {
      setFileError(writeError(reason))
      toast(writeError(reason))
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-[var(--navy)]">Import wizard</h1>
      <div className="flex flex-wrap items-center gap-2">
        <ol className="flex flex-wrap gap-2 text-sm font-semibold">{['Choose', 'Upload', 'Validate', 'Done'].map((label, index) => <li key={label} className={`rounded-full px-3 py-1 ${step === index ? 'bg-[var(--fill)] text-white' : 'bg-[var(--surface-2)]'}`}>{index + 1}. {label}</li>)}</ol>
        {step > 0 ? <button type="button" className="min-h-11 rounded-[10px] border border-[var(--border)] px-3 text-sm font-semibold" onClick={() => { setFileError(''); setStep(step - 1) }}>Back</button> : null}
      </div>
      {fileError ? <p className="rounded-xl bg-[var(--danger-bg)] p-3 text-sm text-[var(--danger)]" role="alert">{fileError}</p> : null}
      {step === 0 ? (
        <Card>
          <div className="flex flex-wrap gap-2">{TEMPLATES.map((item) => <button key={item} type="button" className={`min-h-11 rounded-full px-3 font-semibold capitalize ${type === item ? 'bg-[var(--fill)] text-white' : 'border border-[var(--border)]'}`} onClick={() => setType(item)}>{item}</button>)}</div>
          <div className="mt-3 flex gap-2">
            <a className="min-h-11 rounded-[10px] border border-[var(--border)] px-3 py-2 font-semibold no-underline" href={`/templates/${type}.csv`} download>Download CSV template</a>
            <button type="button" className="min-h-11 rounded-[10px] border border-[var(--border)] px-3 font-semibold" onClick={() => void download('xlsx')}>Download Excel template</button>
            <button type="button" className="min-h-11 rounded-[10px] bg-[var(--fill)] px-3 font-semibold text-white" onClick={() => setStep(1)}>Continue</button>
          </div>
        </Card>
      ) : null}
      {step === 1 ? (
        <Card>
          <label className="grid min-h-40 place-items-center rounded-2xl border-2 border-dashed border-[var(--border)] p-6 text-center">
            Drop an .xlsx or .csv here, or browse
            <input className="mt-3" type="file" accept=".xlsx,.xls,.csv" aria-label="Upload spreadsheet" onChange={(event) => { const file = event.target.files?.[0]; if (file) ingest(file) }} />
          </label>
          <button type="button" className="mt-3 text-sm font-semibold text-[var(--primary)]" onClick={() => fetch('/templates/students-with-errors.csv').then((response) => response.arrayBuffer()).then((buffer) => {
            const file = new File([buffer], 'students-with-errors.csv')
            setType('students'); ingest(file)
          })}>Load the sample file that contains errors</button>
        </Card>
      ) : null}
      {step === 2 ? (
        <Card>
          <p className="font-semibold">{preview.filter((row) => row.valid).length} valid, {preview.filter((row) => !row.valid).length} errors</p>
          <ul className="mt-1 text-sm text-[var(--danger)]">{preview.flatMap((row) => Object.entries(row.errors).map(([field, message]) => <li key={`${row.index}-${field}`}>{field}: {message}</li>))}</ul>
          <div className="mt-2 flex flex-wrap gap-2">{REQUIRED[type].map((field) => (
            <label key={field} className="text-xs">{field}
              <select className="block min-h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)]" value={map[field] ?? ''} onChange={(event) => setMap({ ...map, [field]: event.target.value })}>
                <option value="">Unmapped</option>
                {headers.map((header) => <option key={header}>{header}</option>)}
              </select>
            </label>
          ))}</div>
          <div className="mt-3 max-h-80 min-w-0 overflow-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <tbody>
                {rows.slice(0, 12).map((row, index) => (
                  <tr key={index}>{REQUIRED[type].map((field) => {
                    const error = preview[index]?.errors[field]
                    return <td key={field} className={`border border-[var(--border)] px-2 py-1 ${error ? 'bg-[var(--danger-bg)] text-[var(--danger)]' : ''}`} title={error}>{String(row[map[field] || field] ?? '') || '—'}</td>
                  })}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={createLogins} onChange={(event) => setCreateLogins(event.target.checked)} /> Create demo logins (password OakridgeDemo!26)</label>
          <p className="text-sm text-[var(--muted)]">New teacher and parent emails are skipped unless this is ticked. People who already have a login are matched to that account.</p>
          <button type="button" className="mt-3 min-h-11 rounded-[10px] bg-[var(--fill)] px-4 font-semibold text-white disabled:opacity-60" disabled={importing} onClick={() => void commit()}>{importing ? 'Importing…' : 'Import valid rows'}</button>
          {progress ? <div className="mt-2 h-2 rounded-full bg-[var(--surface-2)]"><span className="block h-2 rounded-full bg-[var(--fill)]" style={{ width: `${progress}%` }} /></div> : null}
        </Card>
      ) : null}
      {step === 3 ? <Card><h2 className="text-xl font-semibold">Import finished</h2><p className="text-sm text-[var(--muted)]">An audit log entry was written. Delivery of any alerts remains simulated.</p></Card> : null}
    </div>
  )
}
