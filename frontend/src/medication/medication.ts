export type MedicationStage = 'WAITING_FOR_DOCTOR' | 'AWAITING_NURSE_REPORT' | 'REPORTED'
export type MedicationConnection = 'CONNECTING' | 'LIVE' | 'RECONNECTING'

export function medicationWriteAllowed(connection: MedicationConnection, busy: boolean): boolean {
  return connection === 'LIVE' && !busy
}

export const pendingItemMessage = 'A request for this item is already waiting for a Doctor on this bed. Choose another item or wait for a response.'

export function pendingItemForBed<T extends { admissionId: string; catalogId: string; status: string }>(
  requests: T[], admissionId: string, catalogId: string,
): boolean {
  return requests.some((request) => request.admissionId === admissionId && request.catalogId === catalogId && request.status === 'PENDING')
}

export function medicationErrorMessage(cause: unknown, fallback = 'Request could not be saved. Refresh and try again.'): string {
  if (cause && typeof cause === 'object') {
    const error = cause as { code?: unknown; message?: unknown }
    if (error.code === '23505') return pendingItemMessage
    if (error.code === 'PGRST202') return 'Medication request function is unavailable. Run verify_phase08.sql in Supabase. If it passes, reload the schema cache; otherwise apply migration 009.'
    if (typeof error.message === 'string' && error.message.trim()) return error.message
  }
  return fallback
}

export function medicationStage(request: { status: string; doctor_reply: string | null; nurse_outcome: string | null }): MedicationStage {
  if (request.nurse_outcome) return 'REPORTED'
  return request.status === 'PENDING' || !request.doctor_reply ? 'WAITING_FOR_DOCTOR' : 'AWAITING_NURSE_REPORT'
}

export function pendingDoctorRequests<T extends { status: string; requestedAt: string }>(rows: T[]): T[] {
  return rows.filter((row) => row.status === 'PENDING')
    .sort((a, b) => Date.parse(a.requestedAt) - Date.parse(b.requestedAt))
}
