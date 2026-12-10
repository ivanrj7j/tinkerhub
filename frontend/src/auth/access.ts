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
  | { kind: 'pending' }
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

export function landingPathForAccess(access: AccessContext): string {
  if (access.kind === 'guest') return '/signin'
  if (access.kind === 'pending') return '/access-pending'
  return landingPathForRole(access.role)
}

export function canVisitRoute(access: AccessContext, path: string): boolean {
  if (path === '/demo' || path.startsWith('/demo/')) return false
  if (path === '/signin' || path === '/signup') return access.kind === 'guest'
  if (path === '/auth/callback') return access.kind === 'guest' || access.kind === 'pending'
  if (path === '/access-pending') return access.kind === 'pending'
  if (access.kind === 'guest' || access.kind === 'pending') return false
  if (path === '/ward' || path === '/handover') return true
  if (path === '/tasks') return access.role === 'NURSE'
  if (path === '/doctor') return access.role === 'DOCTOR'
  if (path === '/admin') return access.role === 'ADMIN'
  if (path === '/admin/staff') return access.role === 'ADMIN'
  return false
}
