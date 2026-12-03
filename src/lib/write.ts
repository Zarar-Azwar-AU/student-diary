const WRITE_MS = 15_000

export function writeError(reason: unknown) {
  const code = typeof reason === 'object' && reason && 'code' in reason ? String((reason as { code: string }).code) : ''
  const message = reason instanceof Error ? reason.message : ''
  if (code === 'resource-exhausted' || message.includes('RESOURCE_EXHAUSTED') || message.includes('write quota')) {
    return 'Daily write limit reached, try later'
  }
  if (code === 'permission-denied' || message.includes('PERMISSION_DENIED') || message.includes('Missing or insufficient permissions')) {
    return 'You do not have permission to save that.'
  }
  if (code === 'deadline-exceeded' || message === 'timed out' || message.includes('timed out')) {
    return 'That save took too long. Try again.'
  }
  return message || 'Could not save.'
}

export function withTimeout<T>(work: Promise<T>, ms = WRITE_MS): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timed out')), ms)
    work.then((value) => {
      clearTimeout(timer)
      resolve(value)
    }, (error: unknown) => {
      clearTimeout(timer)
      reject(error)
    })
  })
}
