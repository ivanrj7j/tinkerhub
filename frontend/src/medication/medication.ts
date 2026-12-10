export type MedicationStage = 'WAITING_FOR_DOCTOR' | 'AWAITING_NURSE_REPORT' | 'REPORTED'
export type MedicationConnection = 'CONNECTING' | 'LIVE' | 'RECONNECTING'

export function medicationWriteAllowed(connection: MedicationConnection, busy: boolean): boolean {
  return connection === 'LIVE' && !busy
}

export function medicationStage(request: { status: string; doctor_reply: string | null; nurse_outcome: string | null }): MedicationStage {
  if (request.nurse_outcome) return 'REPORTED'
  return request.status === 'PENDING' || !request.doctor_reply ? 'WAITING_FOR_DOCTOR' : 'AWAITING_NURSE_REPORT'
}

export function pendingDoctorRequests<T extends { status: string; requestedAt: string }>(rows: T[]): T[] {
  return rows.filter((row) => row.status === 'PENDING')
    .sort((a, b) => Date.parse(a.requestedAt) - Date.parse(b.requestedAt))
}
