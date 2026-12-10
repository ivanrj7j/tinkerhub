export type Role = 'ADMIN' | 'DOCTOR' | 'NURSE'

export type StaffProfile = {
  id: string
  hospital_id: string
  full_name: string
  role: Role
  is_active: true
}

export type AccessContext =
  | { kind: 'guest' }
  | { kind: 'demo'; role: Role }
  | { kind: 'signed-in'; role: Role }

export function parseStaffProfile(value: unknown): StaffProfile | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  if (
    typeof row.id !== 'string' || !row.id ||
    typeof row.hospital_id !== 'string' || !row.hospital_id ||
    typeof row.full_name !== 'string' || !row.full_name ||
    !['ADMIN', 'DOCTOR', 'NURSE'].includes(String(row.role)) ||
    row.is_active !== true
  ) return null
  return row as StaffProfile
}

export function landingPathForRole(role: Role): string {
  return role === 'ADMIN' ? '/admin' : role === 'DOCTOR' ? '/doctor' : '/tasks'
}

export function canVisitRoute(access: AccessContext, path: string): boolean {
  if (path === '/signin' || path === '/demo' || path === '/auth/callback' || path === '/ward') return true
  if (access.kind === 'guest') return false
  if (path === '/handover') return true
  if (path === '/tasks') return access.role === 'NURSE'
  if (path === '/doctor') return access.role === 'DOCTOR'
  if (path === '/admin') return access.role === 'ADMIN'
  return false
}
