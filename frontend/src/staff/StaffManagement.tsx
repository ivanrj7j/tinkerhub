import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Identity } from '../auth/useIdentity'
import { supabase } from '../lib/supabase'
import { approvalPayload, availableShiftsForNurse, buildStaffRoster, shiftReviewPath, shiftWindowLabel } from './onboarding'
import type { StaffRosterItem } from './onboarding'
import { syncWardShifts } from '../assignment/syncShifts'

type Ward = { id: string; name: string }
type Shift = { id: string; ward_id: string; starts_at: string; ends_at: string; status: string }
type Request = { id: string; email: string; full_name: string; requested_at: string }
type Snapshot = { roster: StaffRosterItem[]; wards: Ward[]; shifts: Shift[]; requests: Request[] }

async function loadStaff(identity: Identity): Promise<Snapshot> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const hospitalId = identity.profile.hospital_id
  const [profiles, access, wards, requests] = await Promise.all([
    supabase.from('staff_profiles').select('id,full_name,role,is_active').eq('hospital_id', hospitalId),
    supabase.from('ward_access').select('staff_id,ward_id').eq('hospital_id', hospitalId),
    supabase.from('wards').select('id,name').eq('hospital_id', hospitalId),
    supabase.from('staff_onboarding_requests').select('id,email,full_name,requested_at')
      .eq('hospital_id', hospitalId).eq('status', 'PENDING').order('requested_at'),
  ])
  for (const result of [profiles, access, wards, requests]) if (result.error) throw result.error
  const wardIds = (wards.data ?? []).map((ward) => ward.id)
  await Promise.all(wardIds.map((id) => syncWardShifts(id)))
  const shifts = wardIds.length ? await supabase.from('shifts').select('id,ward_id,starts_at,ends_at,status')
    .in('ward_id', wardIds).in('status', ['ACTIVE', 'PLANNED'])
    .gt('ends_at', new Date().toISOString()).order('starts_at') : { data: [], error: null }
  if (shifts.error) throw shifts.error
  const shiftIds = (shifts.data ?? []).map((shift) => shift.id)
  const shiftStaff = shiftIds.length ? await supabase.from('shift_staff').select('staff_id,shift_id')
    .in('shift_id', shiftIds) : { data: [], error: null }
  if (shiftStaff.error) throw shiftStaff.error
  return {
    roster: buildStaffRoster((profiles.data ?? []) as Parameters<typeof buildStaffRoster>[0],
      access.data ?? [], shiftStaff.data ?? []),
    wards: wards.data ?? [], shifts: shifts.data ?? [], requests: requests.data ?? [],
  }
}

function PendingRequest({ request, wards, shifts, busy, approve }: {
  request: Request; wards: Ward[]; shifts: Shift[]; busy: boolean;
  approve: (requestId: string, role: string, wardId: string, shiftId: string | null) => void
}) {
  const [role, setRole] = useState('NURSE')
  const [wardId, setWardId] = useState(wards[0]?.id ?? '')
  const [shiftId, setShiftId] = useState('')
  const availableShifts = shifts.filter((shift) => shift.ward_id === wardId)
  return <div className="staff-request">
    <div><strong>{request.full_name}</strong><p>{request.email}</p><small>Requested {new Date(request.requested_at).toLocaleString()}</small></div>
    <label>Role <select value={role} onChange={(event) => { setRole(event.target.value); setShiftId('') }}>
      <option value="NURSE">Nurse</option><option value="DOCTOR">Doctor</option>
    </select></label>
    <label>Ward <select value={wardId} onChange={(event) => { setWardId(event.target.value); setShiftId('') }}>
      {wards.map((ward) => <option key={ward.id} value={ward.id}>{ward.name}</option>)}
    </select></label>
    {role === 'NURSE' && <label>Shift <select value={shiftId} onChange={(event) => setShiftId(event.target.value)}>
      <option value="">No shift yet</option>
      {availableShifts.map((shift) => <option key={shift.id} value={shift.id}>{shiftWindowLabel(shift)}</option>)}
    </select></label>}
    <button type="button" disabled={busy || !wardId} onClick={() => approve(request.id, role, wardId, shiftId || null)}>Approve access</button>
  </div>
}

function ShiftJoin({ person, shifts, busy, join }: {
  person: StaffRosterItem; shifts: Shift[]; busy: boolean; join: (staffId: string, shiftId: string) => void
}) {
  const options = availableShiftsForNurse(person, shifts)
  const [choice, setChoice] = useState('')
  const selected = options.some((shift) => shift.id === choice) ? choice : options[0]?.id ?? ''
  if (person.role !== 'NURSE' || !person.active) return null
  if (!options.length) return <span>No other shift available</span>
  return <div className="staff-shift-join">
    <label>Existing shift <select aria-label={`Add ${person.name} to shift`} value={selected} onChange={(event) => setChoice(event.target.value)}>
      {options.map((shift) => <option key={shift.id} value={shift.id}>{shiftWindowLabel(shift)}</option>)}
    </select></label>
    <button type="button" disabled={busy} onClick={() => join(person.id, selected)}>Add to shift</button>
  </div>
}

export default function StaffManagement({ identity }: { identity: Identity }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [reload, setReload] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [joinedShiftId, setJoinedShiftId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setError(null)
    void loadStaff(identity).then((result) => { if (active) setSnapshot(result) })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Staff could not be loaded.') })
    return () => { active = false }
  }, [identity, reload])

  const approve = async (requestId: string, role: string, wardId: string, shiftId: string | null) => {
    if (!supabase || busyId) return
    setBusyId(requestId); setError(null); setMessage(null)
    try {
      const args = approvalPayload(requestId, role, wardId, shiftId)
      const result = await supabase.rpc('approve_staff_access', args)
      if (result.error) throw result.error
      setMessage('Staff access approved. The new staff member can check access again or sign in.')
      setReload((value) => value + 1)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Approval could not be completed.') }
    finally { setBusyId(null) }
  }

  const joinShift = async (staffId: string, shiftId: string) => {
    if (!supabase || busyId) return
    setBusyId(staffId); setError(null); setMessage(null)
    try {
      const result = await supabase.rpc('add_nurse_to_shift', { p_staff_id: staffId, p_shift_id: shiftId })
      if (result.error) throw result.error
      setJoinedShiftId(shiftId)
      setMessage('Nurse joined the selected shift. Bed and task ownership stays as it was until you confirm a shift assignment review.')
      setReload((value) => value + 1)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Shift membership could not be saved.') }
    finally { setBusyId(null) }
  }

  const wardName = (id: string) => snapshot?.wards.find((ward) => ward.id === id)?.name ?? 'Ward'
  return <section className="staff-page">
    <p className="eyebrow">ADMIN WORKSPACE</p>
    <h1>Staff and access</h1>
    <p className="intro">Review accounts and add Nurses to current or planned shifts. Joining a shift does not assign beds or tasks. <Link to="/admin">Create a shift and review assignments</Link>.</p>
    {error && <p className="assignment-error" role="alert">{error}</p>}
    {message && <p className="assignment-note" role="status">{message} {joinedShiftId && <Link to={shiftReviewPath(joinedShiftId)}>Review this shift's assignments</Link>}</p>}
    {!snapshot && !error && <p>Loading staff…</p>}
    {snapshot && <>
      {snapshot.shifts.length === 0 && <p className="assignment-note">No current or planned shifts. <Link to="/admin">Create a ward shift</Link> with its start date, time, duration, and participating Nurses.</p>}
      <section className="assignment-card"><h2>Pending requests · {snapshot.requests.length}</h2>
        {snapshot.requests.length === 0 ? <p>No pending requests.</p> : <div className="staff-list">
          {snapshot.requests.map((request) => <PendingRequest key={request.id} request={request}
            wards={snapshot.wards} shifts={snapshot.shifts} busy={busyId === request.id} approve={(...args) => void approve(...args)} />)}
        </div>}
      </section>
      <section className="assignment-card"><h2>Hospital staff · {snapshot.roster.length}</h2>
        <div className="staff-list">{snapshot.roster.map((person) => <div className="staff-roster-row" key={person.id}>
          <strong>{person.name}</strong><span>{person.role.toLowerCase()} · {person.active ? 'Active' : 'Inactive'}</span>
          <span>{person.wardIds.length ? person.wardIds.map(wardName).join(', ') : 'No ward access'}</span>
          <span>{person.shiftIds.length} current or planned shift{person.shiftIds.length === 1 ? '' : 's'}</span>
          <ShiftJoin person={person} shifts={snapshot.shifts} busy={busyId === person.id} join={(...args) => void joinShift(...args)} />
        </div>)}</div>
      </section>
    </>}
  </section>
}
