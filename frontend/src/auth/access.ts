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

export function landingPathForAccess(access: AccessContext): string {
  if (access.kind === 'guest') return '/signin'
  if (access.kind === 'pending') return '/access-pending'
  const path = landingPathForRole(access.role)
  return access.kind === 'demo' ? `/demo${path}` : path
}

export function canVisitRoute(access: AccessContext, path: string): boolean {
  if (path === '/demo') return true
  if (path === '/signin' || path === '/signup') return access.kind === 'guest'
  if (path === '/auth/callback') return access.kind === 'guest' || access.kind === 'pending'
  if (path === '/access-pending') return access.kind === 'pending'
  if (access.kind === 'guest' || access.kind === 'pending') return false
  const workspacePath = access.kind === 'demo' ? path.startsWith('/demo/') ? path.slice(5) : null : path
  if (workspacePath === '/ward' || workspacePath === '/handover') return true
  if (workspacePath === '/tasks') return access.role === 'NURSE'
  if (workspacePath === '/doctor') return access.role === 'DOCTOR'
  if (workspacePath === '/admin') return access.role === 'ADMIN'
  if (workspacePath === '/admin/staff') return access.kind === 'signed-in' && access.role === 'ADMIN'
  return false
}
