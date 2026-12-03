const WRITE_MS = 15_000

export function briefFields(parentUids: string[] | undefined, fields: Record<string, unknown>) {
  const guardians = (parentUids ?? []).filter((id) => Boolean(id))
  if (guardians.length === 0) return fields
  return { ...fields, parentUids: guardians }
}

export function writeError(reason: unknown) {
  const code = typeof reason === 'object' && reason && 'code' in reason ? String((reason as { code: string }).code) : ''
  const message = reason instanceof Error ? reason.message : ''
  if (code === 'resource-exhausted' || code === 'deadline-exceeded' || message.includes('RESOURCE_EXHAUSTED') || message.includes('write quota') || message === 'timed out' || message.includes('timed out')) {
    return 'Daily write limit reached, try later'
  }
  if (code === 'permission-denied' || message.includes('PERMISSION_DENIED') || message.includes('Missing or insufficient permissions')) {
    return 'You do not have permission to save that.'
  }
  return message || 'Could not save.'
}

export function withTimeout<T>(work: Promise<T>, ms = WRITE_MS): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Object.assign(new Error('timed out'), { code: 'resource-exhausted' })), ms)
    work.then((value) => {
      clearTimeout(timer)
      resolve(value)
    }, (error: unknown) => {
      clearTimeout(timer)
      reject(error)
    })
  })
}
