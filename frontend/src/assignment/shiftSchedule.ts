export function prepareShiftWindow(localStart: string, hours: number, now = Date.now()) {
  if (!Number.isFinite(hours) || hours < 0.5 || hours > 24 || hours * 60 % 1 !== 0) {
    throw new Error('Shift duration must be between 0.5 and 24 hours.')
  }
  const start = new Date(localStart).getTime()
  if (!Number.isFinite(start) || start < now - 5 * 60_000) throw new Error('Choose a shift start now or in the future.')
  const end = start + hours * 60 * 60_000
  return { startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(),
    durationMinutes: Math.round(hours * 60), status: start <= now ? 'ACTIVE' as const : 'PLANNED' as const }
}

export function shiftCreationError(cause: unknown): string {
  if (cause && typeof cause === 'object') {
    const issue = cause as { code?: unknown; message?: unknown }
    if (issue.code === 'PGRST202') return 'Shift scheduling is not installed. Apply migration 010 in Supabase, then try again.'
    if (typeof issue.message === 'string' && issue.message.trim()) return issue.message
  }
  return 'Shift could not be created. Check the database migration and try again.'
}

export function assertShiftSyncResult(error: { code?: string; message: string } | null): void {
  if (error && error.code !== 'PGRST202') throw new Error(error.message)
}
