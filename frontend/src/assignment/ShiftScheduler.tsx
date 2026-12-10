import { useEffect, useState } from 'react'
import type { Identity } from '../auth/useIdentity'
import { supabase } from '../lib/supabase'
import { prepareShiftWindow, shiftCreationError } from './shiftSchedule'

type Ward = { id: string; name: string }
type Nurse = { id: string; name: string; wardIds: string[] }
const defaultStart = () => {
  const date = new Date(Date.now() + 30 * 60_000)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export default function ShiftScheduler({ identity, onCreated }: { identity: Identity; onCreated: (id: string) => void }) {
  const [wards, setWards] = useState<Ward[]>([])
  const [nurses, setNurses] = useState<Nurse[]>([])
  const [wardId, setWardId] = useState('')
  const [start, setStart] = useState(defaultStart)
  const [hours, setHours] = useState(8)
  const [selected, setSelected] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  useEffect(() => {
    if (!supabase) return
    const client = supabase
    let active = true
    void (async () => {
      const [wardResult, profiles, access] = await Promise.all([
        client.from('wards').select('id,name').eq('hospital_id', identity.profile.hospital_id).eq('status', 'ACTIVE'),
        client.from('staff_profiles').select('id,full_name').eq('hospital_id', identity.profile.hospital_id).eq('role', 'NURSE').eq('is_active', true),
        client.from('ward_access').select('staff_id,ward_id').eq('hospital_id', identity.profile.hospital_id),
      ])
      for (const result of [wardResult, profiles, access]) if (result.error) throw result.error
      if (!active) return
      setWards(wardResult.data ?? [])
      setWardId((current) => current || wardResult.data?.[0]?.id || '')
      setNurses((profiles.data ?? []).map((person) => ({ id: person.id, name: person.full_name,
        wardIds: (access.data ?? []).filter((entry) => entry.staff_id === person.id).map((entry) => entry.ward_id) })))
    })().catch((cause) => { if (active) setError(shiftCreationError(cause)) })
    return () => { active = false }
  }, [identity.profile.hospital_id])
  const available = nurses.filter((nurse) => nurse.wardIds.includes(wardId))
  const toggle = (id: string) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  const create = async () => {
    if (!supabase || busy) return
    setBusy(true); setError(null); setMessage(null)
    try {
      const window = prepareShiftWindow(start, hours)
      const chosen = selected.filter((id) => available.some((nurse) => nurse.id === id))
      if (!wardId || !chosen.length) throw new Error('Choose a ward and at least one Nurse.')
      const result = await supabase.rpc('create_ward_shift', {
        p_ward_id: wardId, p_starts_at: window.startsAt, p_duration_minutes: window.durationMinutes, p_nurse_ids: chosen,
      })
      if (result.error) throw result.error
      setMessage(`Shift created: ${new Date(window.startsAt).toLocaleString()} to ${new Date(window.endsAt).toLocaleString()}. Review assignments below.`)
      onCreated(result.data as string)
    } catch (cause) { setError(shiftCreationError(cause)) }
    finally { setBusy(false) }
  }
  return <section className="assignment-card shift-scheduler">
    <h2>Create a ward shift</h2>
    <p>Choose the start, duration, and participating Nurses. Creating a shift does not change bed or task owners; confirm those in the review below.</p>
    {error && <p className="assignment-error" role="alert">{error}</p>}
    {message && <p className="assignment-note" role="status">{message}</p>}
    <div className="shift-fields">
      <label>Ward <select value={wardId} onChange={(event) => { setWardId(event.target.value); setSelected([]) }}>
        {wards.map((ward) => <option key={ward.id} value={ward.id}>{ward.name}</option>)}
      </select></label>
      <label>Start date and time <input type="datetime-local" value={start} onChange={(event) => setStart(event.target.value)} /></label>
      <label>Duration in hours <input type="number" min="0.5" max="24" step="0.5" value={hours} onChange={(event) => setHours(Number(event.target.value))} /></label>
    </div>
    <fieldset><legend>Participating Nurses</legend><div className="shift-nurses">
      {available.map((nurse) => <label key={nurse.id}><input type="checkbox" checked={selected.includes(nurse.id)} onChange={() => toggle(nurse.id)} /> {nurse.name}</label>)}
      {available.length === 0 && <p>No active Nurses have access to this ward yet. Approve them in Staff and access.</p>}
    </div></fieldset>
    <button type="button" disabled={busy || !wardId || !available.length} onClick={() => void create()}>{busy ? 'Creating…' : 'Create shift'}</button>
  </section>
}
