import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Identity } from '../auth/useIdentity'
import { supabase } from '../lib/supabase'
import { summarizeHandover } from './handover'
import { loadHandover } from './loadHandover'
import type { HandoverSnapshot } from './loadHandover'
import { demoNow } from '../admin/demo'

const dateTime = (value: string) => new Date(value).toLocaleString()
const bedPath = (label: string) => `/ward?bed=${encodeURIComponent(label)}`

export default function HandoverPage({ identity }: { identity: Identity }) {
  const wardId = identity.wardIds[0]
  const [snapshot, setSnapshot] = useState<HandoverSnapshot | null>(null)
  const [shiftId, setShiftId] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [realNow, setRealNow] = useState(Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setRealNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!wardId) return
    let active = true
    void loadHandover(wardId, identity.profile.hospital_id, shiftId)
      .then((result) => { if (active) { setSnapshot(result); setError(null) } })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Handover could not be loaded') })
    return () => { active = false }
  }, [wardId, identity.profile.hospital_id, shiftId, reload])
  useEffect(() => {
    if (!wardId || !supabase) return
    const client = supabase
    const refresh = () => setReload((n) => n + 1)
    const channel = client.channel(`handover:${wardId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks', filter: `ward_id=eq.${wardId}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'medication_requests', filter: `ward_id=eq.${wardId}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cover_requests' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'demo_settings', filter: `ward_id=eq.${wardId}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'admin_rule_events', filter: `ward_id=eq.${wardId}` }, refresh)
      .subscribe()
    return () => { void client.removeChannel(channel) }
  }, [wardId])
  const displayNow = demoNow(realNow, snapshot?.demoOffsetMinutes ?? 0)
  const summary = snapshot ? summarizeHandover(snapshot.tasks, snapshot.medication, snapshot.covers, displayNow, snapshot.nurses) : null
  const exceptions = snapshot?.tasks.filter((task) => task.status === 'DELAYED' || (task.status === 'PENDING' && Date.parse(task.dueAt) < displayNow)) ?? []
  return <section className="handover-page">
    <p className="eyebrow">WARD HANDOVER</p><h1>Shift handover</h1>
    <p className="intro">Unresolved coordination work and attributed activity for this ward. Counts describe workload, not staff quality.</p>
    {snapshot && snapshot.demoOffsetMinutes > 0 && <p className="demo-clock-label">Demo display clock +{snapshot.demoOffsetMinutes} min · stored event times are unchanged</p>}
    {error && <p className="assignment-error" role="alert">{error}</p>}
    {!wardId && <p role="alert">No ward access is configured for this account.</p>}
    {!snapshot && !error && wardId && <p>Loading handover…</p>}
    {snapshot && <><div className="handover-toolbar"><label>Shift <select value={snapshot.shift?.id ?? ''} onChange={(event) => setShiftId(event.target.value)}>
      {snapshot.shifts.map((shift) => <option key={shift.id} value={shift.id}>{dateTime(shift.starts_at)} – {dateTime(shift.ends_at)} · {shift.status}</option>)}
    </select></label><button type="button" onClick={() => setReload((n) => n + 1)}>Refresh</button></div>
      {!snapshot.shift && <p>No shifts are configured. An Admin can create one on the Admin page.</p>}
      {summary && <><div className="handover-counts">
        {Object.entries({ 'Open tasks': summary.counts.open, Overdue: summary.counts.overdue, Delayed: summary.counts.delayed,
          'Pending Doctor requests': summary.counts.pendingMedication, 'Open cover': summary.counts.openCover,
          'High-acuity beds with open work': summary.counts.highAcuity }).map(([label, count]) => <div key={label}><span>{label}</span><strong>{count}</strong></div>)}
      </div>
      <section className="handover-section"><h2>Needs follow-up</h2>
        {exceptions.length === 0 && <p>No overdue or delayed tasks on this shift.</p>}
        {exceptions.map((task) => <Link key={task.id} className="handover-row" to={bedPath(task.bedLabel)}><strong>{task.bedLabel}</strong><span>{task.title}</span><span>{task.status === 'DELAYED' ? 'Delayed' : 'Overdue'} · {dateTime(task.dueAt)}</span><span>{task.ownerName ?? 'Unassigned'}</span></Link>)}
        {snapshot.medication.filter((item) => item.status === 'PENDING').map((item) => <Link key={item.id} className="handover-row" to={bedPath(item.bedLabel)}><strong>{item.bedLabel}</strong><span>{item.item}</span><span>Waiting for Doctor reply</span></Link>)}
        {[...new Map(snapshot.tasks.filter((task) => task.acuity === 'HIGH' && (task.status === 'PENDING' || task.status === 'DELAYED'))
          .map((task) => [task.admissionId, task])).values()].map((task) => <Link key={`acuity-${task.admissionId}`} className="handover-row" to={bedPath(task.bedLabel)}><strong>{task.bedLabel}</strong><span>High-acuity flag</span><span>Open shift work needs review</span></Link>)}
        {snapshot.covers.filter((item) => item.status === 'OPEN' || item.status === 'ACCEPTED').map((item) => <Link key={item.id} className="handover-row" to={bedPath(item.bedLabel)}><strong>{item.bedLabel}</strong><span>{item.taskTitle}</span><span>Cover {item.status.toLowerCase()}</span></Link>)}
      </section>
      <section className="handover-section"><h2>Completed this shift</h2>
        {snapshot.tasks.filter((task) => task.status === 'DONE').length === 0 && <p>No completed tasks in this shift yet.</p>}
        {snapshot.tasks.filter((task) => task.status === 'DONE').map((task) => <Link key={task.id} className="handover-row" to={bedPath(task.bedLabel)}><strong>{task.bedLabel}</strong><span>{task.title}</span><span>Done</span><span>{task.ownerName ?? 'Unassigned'}</span></Link>)}
      </section>
      <section className="handover-section"><h2>Nurse work summary</h2><p>Descriptive counts for this shift; not a ranking.</p>
        <div className="handover-nurses">{summary.nurses.map((nurse) => <div key={nurse.id}><strong>{nurse.name}</strong><span>{nurse.assigned} assigned · {nurse.completed} completed · {nurse.delayed} delayed · {nurse.overdue} overdue</span><span>{nurse.estimatedMinutes} estimated min · {nurse.coverRequested} cover requested · {nurse.coverAccepted} accepted</span></div>)}</div>
      </section>
      <section className="handover-section"><h2>Activity history</h2><p>Read-only events, latest first.</p>
        {snapshot.activity.length === 0 && <p>No activity on this shift yet.</p>}
        <ol className="handover-activity">{snapshot.activity.map((event) => <li key={event.id}><time>{dateTime(event.at)}</time> · {event.actor} · {event.action} · {event.bedLabel === 'Ward' ? 'Ward' : <Link to={bedPath(event.bedLabel)}>{event.bedLabel}</Link>} · {event.detail}</li>)}</ol>
      </section></>}
    </>}
  </section>
}
