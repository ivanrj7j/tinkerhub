import type { Role } from '../auth/access'

export type StaffRow = { id: string; full_name: string; role: Role; is_active: boolean }
export type WardAccessRow = { staff_id: string; ward_id: string }
export type ShiftStaffRow = { staff_id: string; shift_id: string }
export type StaffRosterItem = {
  id: string; name: string; role: Role; active: boolean; wardIds: string[]; shiftIds: string[]
}

export function normalizeStaffName(value: string): string {
  const name = value.trim().replace(/\s+/g, ' ')
  if (name.length < 2 || name.length > 100) throw new Error('Enter a name between 2 and 100 characters.')
  return name
}

export function buildStaffRoster(
  profiles: StaffRow[], wardAccess: WardAccessRow[], shiftStaff: ShiftStaffRow[],
): StaffRosterItem[] {
  return profiles.map((person) => ({
    id: person.id, name: person.full_name, role: person.role, active: person.is_active,
    wardIds: wardAccess.filter((row) => row.staff_id === person.id).map((row) => row.ward_id),
    shiftIds: shiftStaff.filter((row) => row.staff_id === person.id).map((row) => row.shift_id),
  })).sort((a, b) => a.name.localeCompare(b.name))
}

export function approvalPayload(requestId: string, role: string, wardId: string, shiftId: string | null) {
  if (role !== 'NURSE' && role !== 'DOCTOR') throw new Error('Choose a Nurse or Doctor role.')
  if (!wardId) throw new Error('Choose a ward.')
  if (shiftId && role !== 'NURSE') throw new Error('Only a Nurse can join a shift from this screen.')
  return { p_request_id: requestId, p_role: role, p_ward_id: wardId, p_shift_id: shiftId }
}

export function availableShiftsForNurse<T extends { id: string; ward_id: string }>(
  person: StaffRosterItem, shifts: T[],
): T[] {
  if (!person.active || person.role !== 'NURSE') return []
  return shifts.filter((shift) => person.wardIds.includes(shift.ward_id) && !person.shiftIds.includes(shift.id))
}

export function shiftWindowLabel(
  shift: { status: string; starts_at: string; ends_at: string },
  locale?: string, timeZone?: string,
): string {
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23', timeZone })
  return `${shift.status} · ${dateTime.format(new Date(shift.starts_at))} – ${dateTime.format(new Date(shift.ends_at))}`
}

export function shiftReviewPath(shiftId: string): string {
  return `/admin?shift=${encodeURIComponent(shiftId)}`
}
