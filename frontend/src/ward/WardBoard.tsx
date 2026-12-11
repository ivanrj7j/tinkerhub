import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Activity, BedDouble, ClipboardList, Radio, RefreshCw, X } from 'lucide-react'
import type { Identity } from '../auth/useIdentity'
import { supabase } from '../lib/supabase'
import { bedOwnership, bedState, boardLayouts, filterBeds, groupRounds, summarizeWard, taskDueState } from './board'
import type { BoardBed, BoardLayout, BoardTask } from './board'
import { loadPatientDetail, loadWard } from './loadWard'
import type { ShiftNurse } from './loadWard'
import type { CoverRequest } from './coverFlow'
import { taskListSections } from './taskFlow'
import MedicationWorkspace from '../medication/MedicationWorkspace'
import { activeWardAlerts, demoNow } from '../admin/demo'

type Props = {
  identity: Identity
  scope: 'WARD' | 'MY'
  selectedNurse: string | null
  onSelectNurse: (id: string | null) => void
}

const stateLabel: Record<string, string> = {
  EMPTY: 'Empty', OVERDUE: 'Overdue', DUE_SOON: 'Due soon', DELAYED: 'Delayed', UPCOMING: 'Upcoming', DONE: 'Done', CANCELLED: 'Cancelled', CLEAR: 'All clear',
}
const timeLabel = (iso: string) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date(iso))

export default function WardBoard({ identity, scope, selectedNurse, onSelectNurse }: Props) {
  const location = useLocation()
  const openedBedQuery = useRef('')
  const loadedOnce = useRef(false)
  const [beds, setBeds] = useState<BoardBed[]>([])
  const [covers, setCovers] = useState<CoverRequest[]>([])
  const [shiftNurses, setShiftNurses] = useState<Record<string, ShiftNurse[]>>({})
  const [live, setLive] = useState<'CONNECTING' | 'LIVE' | 'RECONNECTING'>('CONNECTING')
  const [wardId, setWardId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [layout, setLayout] = useState<BoardLayout>(scope === 'MY' ? 'LIST' : 'GRID')
  const [selectedBedId, setSelectedBedId] = useState<string | null>(null)
  const [patient, setPatient] = useState<{ name: string; mrn: string; visit: string | null } | null>(null)
  const [patientError, setPatientError] = useState<string | null>(null)
  const [realNow, setRealNow] = useState(Date.now())
  const [demoOffset, setDemoOffset] = useState(0)
  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState<string[]>([])
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([])
  const [busyTask, setBusyTask] = useState<string | null>(null)
  const [delayReason, setDelayReason] = useState('Busy with emergency')
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [coverTaskId, setCoverTaskId] = useState<string | null>(null)
  const [coverRecipientId, setCoverRecipientId] = useState('')
  const [coverReason, setCoverReason] = useState('')
  const [emergency, setEmergency] = useState(false)

  useEffect(() => {
    const timer = window.setInterval(() => setRealNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => { setLayout(scope === 'MY' ? 'LIST' : 'GRID') }, [scope])

  useEffect(() => {
    let active = true
    if (!loadedOnce.current) { setLoading(true); setError(null) }
    const refresh = async () => {
      try {
        let currentWard = identity.wardIds[0]
        if (!currentWard && identity.profile.role === 'ADMIN' && supabase) {
          const result = await supabase.from('wards').select('id').eq('hospital_id', identity.profile.hospital_id).limit(1).maybeSingle()
          if (result.error) throw result.error
          currentWard = result.data?.id
        }
        if (!currentWard) throw new Error('No ward access is configured for this account.')
        const result = await loadWard(currentWard)
        if (!active) return
        setWardId(currentWard)
        setBeds(result.beds)
        setCovers(result.covers)
        setShiftNurses(result.shiftNurses)
        setDemoOffset(result.demoOffsetMinutes)
        loadedOnce.current = true
        setError(null)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Ward data could not be loaded.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void refresh()
    return () => { active = false }
  }, [identity, reload])

  useEffect(() => {
    if (!wardId || !supabase) return
    const client = supabase
    setLive('CONNECTING')
    const refresh = () => setReload((value) => value + 1)
    const channel = client.channel(`ward-live:${wardId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks', filter: `ward_id=eq.${wardId}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cover_requests' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'task_events' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shift_assignment_reviews', filter: `ward_id=eq.${wardId}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'demo_settings', filter: `ward_id=eq.${wardId}` }, refresh)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') { setLive('LIVE'); refresh() }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') setLive('RECONNECTING')
      })
    return () => { void client.removeChannel(channel) }
  }, [identity, wardId])

  const now = demoNow(realNow, demoOffset)
  const showBoard = !loading && (!error || loadedOnce.current)
  const effectiveNurse = scope === 'MY' ? identity.profile.id : selectedNurse
  const visibleBeds = useMemo(() => filterBeds(beds, effectiveNurse), [beds, effectiveNurse])
  const openCovers = useMemo(() => covers.filter((cover) => cover.status === 'OPEN' && Date.parse(cover.expiresAt) > realNow), [covers, realNow])
  const summary = useMemo(() => summarizeWard(beds, now, openCovers.length), [beds, now, openCovers])
  const rounds = useMemo(() => groupRounds(visibleBeds, now), [visibleBeds, now])
  const myTasks = useMemo(() => taskListSections(visibleBeds, now), [visibleBeds, now])
  const strongAlerts = useMemo(() => activeWardAlerts(beds.flatMap((bed) => bed.tasks.map((task) => ({
    taskId: task.id, bedLabel: bed.label, title: task.title, dueAt: task.dueAt, status: task.status, priority: task.priority,
  }))), covers.map((cover) => ({ taskId: cover.taskId, emergency: cover.emergency, status: cover.status, expiresAt: cover.expiresAt })), now, realNow), [beds, covers, now, realNow])
  const selectedBed = beds.find((bed) => bed.id === selectedBedId) ?? null
  useEffect(() => {
    const label = new URLSearchParams(location.search).get('bed')
    if (!label || !beds.length || openedBedQuery.current === label) return
    const bed = beds.find((item) => item.label === label)
    if (bed) { openedBedQuery.current = label; setSelectedBedId(bed.id) }
  }, [beds, location.search])
  const nurses = summary.workload
  const actorId = identity.profile.role === 'NURSE' ? identity.profile.id : null
  const visibleCovers = scope === 'MY'
    ? covers.filter((cover) => actorId && (cover.requestedBy === actorId || cover.recipientId === actorId))
      .sort((a, b) => Date.parse(b.requestedAt) - Date.parse(a.requestedAt)).slice(0, 10)
    : openCovers

  useEffect(() => {
    if (!selectedBedId) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelectedBedId(null) }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedBedId])

  const openBed = (id: string) => { setSelectedBedId(id); setPatient(null); setPatientError(null) }
  const revealPatient = async () => {
    if (!wardId || !selectedBed?.admissionId) return
    setPatientError(null)
    try { setPatient(await loadPatientDetail(selectedBed.admissionId)) }
    catch (cause) { setPatientError(cause instanceof Error ? cause.message : 'Patient detail could not be loaded.') }
  }
  const canAct = (task: BoardTask) => {
    const actorId = identity.profile.role === 'NURSE' ? identity.profile.id : null
    return Boolean(actorId && task.ownerId === actorId && (task.status === 'PENDING' || task.status === 'DELAYED') && live === 'LIVE' && !error)
  }
  const recipientsFor = (task: BoardTask) => (shiftNurses[task.shiftId ?? ''] ?? [])
    .filter((nurse) => nurse.id !== actorId)
  const coverFor = (taskId: string) => openCovers.find((cover) => cover.taskId === taskId)

  const requestCover = async (task: BoardTask) => {
    const recipient = recipientsFor(task).find((person) => person.id === coverRecipientId)
    if (!canAct(task) || !recipient || busyTask) return
    setBusyTask(task.id); setActionMessage(null)
    try {
      if (!supabase) throw new Error('Supabase is not configured')
      const result = await supabase.rpc('request_task_cover', {
        p_task_id: task.id, p_recipient_id: recipient.id, p_emergency: emergency, p_reason: coverReason || null,
      })
      if (result.error) throw result.error
      setReload((value) => value + 1)
      setCoverTaskId(null); setCoverRecipientId(''); setEmergency(false); setCoverReason('')
      setActionMessage(`Cover requested from ${recipient.name}.`)
    } catch (cause) { setActionMessage(cause instanceof Error ? cause.message : 'Cover request could not be saved.') }
    finally { setBusyTask(null) }
  }
  const respondCover = async (cover: CoverRequest, action: 'ACCEPTED' | 'DECLINED' | 'CANCELLED') => {
    if (!actorId || busyTask || live !== 'LIVE' || error) return
    setBusyTask(cover.taskId); setActionMessage(null)
    try {
      if (!supabase) throw new Error('Supabase is not configured')
      const result = await supabase.rpc('respond_task_cover', { p_cover_id: cover.id, p_action: action })
      if (result.error) throw result.error
      setReload((value) => value + 1)
      const outcome = (result.data as { status: string }).status
      setActionMessage(outcome === action ? `Cover ${action.toLowerCase()}.` : `Cover is now ${outcome.toLowerCase()}. Refresh to review the task.`)
    } catch (cause) { setActionMessage(cause instanceof Error ? cause.message : 'Cover response could not be saved. Refresh and try again.') }
    finally { setBusyTask(null) }
  }
  const actOnTask = async (task: BoardTask, action: 'DONE' | 'DELAYED') => {
    if (!canAct(task) || busyTask) return
    setBusyTask(task.id)
    setActionMessage(null)
    try {
      if (!supabase) throw new Error('Supabase is not configured')
      const { error: actionError } = await supabase.rpc('act_on_task', {
        p_task_id: task.id, p_action: action, p_reason: action === 'DELAYED' ? delayReason : null,
      })
      if (actionError) throw actionError
      setReload((value) => value + 1)
      setActionMessage(`${task.title} marked ${action === 'DONE' ? 'done' : 'delayed'}.`)
    } catch (cause) {
      setActionMessage(cause instanceof Error ? cause.message : 'Task update could not be saved.')
    } finally { setBusyTask(null) }
  }
  const taskActions = (task: BoardTask) => canAct(task) && <div className="task-actions">
    <button type="button" disabled={busyTask !== null} onClick={() => void actOnTask(task, 'DONE')}>Done</button>
    {task.status === 'PENDING' && <><select aria-label={`Delay reason for ${task.title}`} value={delayReason} onChange={(event) => setDelayReason(event.target.value)}>
      <option>Busy with emergency</option><option>Waiting for supplies</option><option>Patient unavailable</option>
    </select><button type="button" disabled={busyTask !== null} onClick={() => void actOnTask(task, 'DELAYED')}>Delay</button></>}
    {!coverFor(task.id) && recipientsFor(task).length > 0 && <><button type="button" disabled={busyTask !== null} onClick={() => { setCoverTaskId(coverTaskId === task.id ? null : task.id); setCoverRecipientId(recipientsFor(task)[0].id); setEmergency(false) }}>Request cover</button>
      <button type="button" disabled={busyTask !== null} onClick={() => { setCoverTaskId(task.id); setCoverRecipientId(recipientsFor(task)[0].id); setEmergency(true); setCoverReason('Emergency workload') }}>Emergency</button></>}
    {coverTaskId === task.id && <div className="cover-form">
      <label>Cover nurse <select value={coverRecipientId} onChange={(event) => setCoverRecipientId(event.target.value)}>{recipientsFor(task).map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
      <label>Reason <select value={coverReason} onChange={(event) => setCoverReason(event.target.value)}><option value="">No reason</option><option>Emergency workload</option><option>Competing urgent task</option><option>Temporary unavailability</option></select></label>
      <label className="cover-check"><input type="checkbox" checked={emergency} onChange={(event) => setEmergency(event.target.checked)} /> Emergency</label>
      <button type="button" disabled={!coverRecipientId || busyTask !== null} onClick={() => void requestCover(task)}>Send request</button>
    </div>}
  </div>
  const info = [
    { label: 'Due soon', value: summary.dueSoon, icon: ClipboardList },
    { label: 'Overdue', value: summary.overdue, icon: Activity },
    { label: 'Cover requests', value: summary.coverRequests, icon: Radio },
    { label: 'Occupied beds', value: `${summary.occupied}/${summary.totalBeds}`, icon: BedDouble },
  ]

  return (
    <div className={`ward-workspace${scope === 'MY' ? ' ward-workspace-my' : ''}`}>
      <section className="welcome ward-welcome">
        <p className="eyebrow">WARD WORKSPACE</p>
        <h1>{scope === 'MY' ? 'My Tasks' : 'Ward overview'}</h1>
        <p className="intro">{scope === 'MY' ? 'Your assigned work. Open a bed for its timeline or authorized patient detail.' : 'Current ward locations and work. Patient identity appears only after an authorized detail request.'}</p>
        {demoOffset > 0 && <p className="demo-clock-label">Demo display clock +{demoOffset} min · stored task and activity times are unchanged</p>}
        {scope === 'MY' && <p className="mobile-live-label" role="status">Connection: {live === 'LIVE' ? 'Live' : live === 'CONNECTING' ? 'Connecting' : 'Reconnecting'}</p>}
      </section>

      {strongAlerts.length > 0 && <section className="strong-alerts" aria-label="Urgent ward alerts">
        <h2>Urgent alerts <span>{strongAlerts.length} active</span></h2>
        {strongAlerts.filter((alert) => !dismissedAlerts.includes(alert.taskId)).map((alert) => <div className="strong-alert" key={alert.taskId}>
          <strong>{alert.kind === 'EMERGENCY_COVER' ? 'Emergency cover' : 'Critical task overdue'} · {alert.bedLabel} · {alert.title}</strong>
          <div><button type="button" onClick={() => setAcknowledgedAlerts((items) => [...new Set([...items, alert.taskId])])}>{acknowledgedAlerts.includes(alert.taskId) ? 'Acknowledged' : 'Acknowledge'}</button>
            <button type="button" onClick={() => setDismissedAlerts((items) => [...new Set([...items, alert.taskId])])}>Dismiss</button></div>
        </div>)}
        {strongAlerts.every((alert) => dismissedAlerts.includes(alert.taskId)) && <p>All current alerts dismissed. Underlying work remains on the board.</p>}
      </section>}

      <section className="quick-grid" aria-label="Ward quick information">
        {info.map(({ label, value, icon: Icon }) => <article className="quick-card" key={label}><div className="quick-card-icon"><Icon size={18} aria-hidden="true" /></div><p>{label}</p><strong>{value}</strong></article>)}
      </section>

      <section className="cover-section" aria-label="Cover requests">
        <div className="cover-heading"><div><p className="eyebrow">SHIFT COVER</p><h2>{scope === 'MY' ? 'My cover requests' : 'Open cover requests'}</h2></div>
          <span className={`live-status ${live !== 'LIVE' ? 'live-status-waiting' : ''}`}>{live === 'LIVE' ? 'Live' : live === 'CONNECTING' ? 'Connecting' : 'Reconnecting'}</span></div>
        {live !== 'LIVE' && <p className="board-message">Live updates are unavailable. Task and cover actions are paused. Use Refresh after the connection returns.</p>}
        {visibleCovers.length === 0 && <p className="board-message">No cover requests in this view.</p>}
        <div className="cover-list">{visibleCovers.map((cover) => {
          const bed = beds.find((item) => item.tasks.some((task) => task.id === cover.taskId))
          const task = bed?.tasks.find((item) => item.id === cover.taskId)
          if (!bed || !task) return null
          const status = cover.status === 'OPEN' && Date.parse(cover.expiresAt) <= realNow ? 'EXPIRED' : cover.status
          return <article className={`cover-card${cover.emergency && status === 'OPEN' ? ' cover-emergency' : ''}`} key={cover.id}>
            <div><strong>{cover.emergency ? 'Emergency · ' : ''}{bed.label} · {task.title}</strong><p>{stateLabel[taskDueState(task, now)]} · Due {timeLabel(task.dueAt)} · {task.priority.toLowerCase()} priority</p>
              <p>{cover.requesterName} → {cover.recipientName}{cover.reason ? ` · ${cover.reason}` : ''}</p></div>
            <div className="cover-card-actions"><span>{status === 'OPEN' ? 'Waiting for cover' : status.charAt(0) + status.slice(1).toLowerCase()}</span>
              {status === 'OPEN' && actorId === cover.recipientId && <><button type="button" disabled={busyTask !== null || live !== 'LIVE' || Boolean(error)} onClick={() => void respondCover(cover, 'ACCEPTED')}>Accept</button><button type="button" disabled={busyTask !== null || live !== 'LIVE' || Boolean(error)} onClick={() => void respondCover(cover, 'DECLINED')}>Decline</button></>}
              {status === 'OPEN' && actorId === cover.requestedBy && <button type="button" disabled={busyTask !== null || live !== 'LIVE' || Boolean(error)} onClick={() => void respondCover(cover, 'CANCELLED')}>Cancel</button>}
            </div>
          </article>
        })}</div>
      </section>
      {actionMessage && <p className="action-message" role="status">{actionMessage}</p>}

      <section className="ward-section" aria-label="Ward board">
        <div className="ward-toolbar">
          <div><p className="eyebrow">CENTRAL WARD BOARD</p><h2>{scope === 'MY' ? 'Assigned work' : 'All beds'}</h2></div>
          <div className="toolbar-actions">
            {scope === 'WARD' && <><label htmlFor="nurse-filter">Nurse view</label>
            <select id="nurse-filter" value={selectedNurse ?? ''} onChange={(event) => onSelectNurse(event.target.value || null)}>
              <option value="">All nurses</option>
              {nurses.map((nurse) => <option key={nurse.ownerId} value={nurse.ownerId}>{nurse.ownerName}</option>)}
            </select></>}
            <div className="segmented" aria-label="Board layout">
              {boardLayouts(scope).map((view) => <button key={view} type="button" aria-pressed={layout === view} onClick={() => setLayout(view)}>{view === 'LIST' ? 'Task list' : view === 'GRID' ? 'Bed grid' : 'Rounds'}</button>)}
            </div>
            <button type="button" className="refresh-button" onClick={() => setReload((value) => value + 1)} aria-label="Refresh ward data"><RefreshCw size={17} /></button>
          </div>
        </div>
        <div className="workload-row" aria-label="Nurse workload counts">
          {nurses.map((nurse) => <span key={nurse.ownerId}>{nurse.ownerName}: <strong>{nurse.count} pending</strong></span>)}
          {nurses.length === 0 && <span>No nurse-owned tasks yet</span>}
        </div>
        {loading && <p className="board-message">Loading ward…</p>}
        {error && <p className="board-message" role="alert">{error}{loadedOnce.current ? ' Showing the last loaded ward. Actions are paused.' : ''} <button type="button" onClick={() => setReload((value) => value + 1)}>Retry</button></p>}
        {showBoard && scope === 'MY' && layout === 'LIST' && <div className="my-task-list">
          <section className="task-list-section" aria-label="Tasks needing action">
            <div className="task-list-heading"><h3>Needs action <span>{myTasks.actionable.length}</span></h3><p>Your open tasks, most urgent first. Task and cover actions are available here.</p></div>
            {myTasks.actionable.map((task) => <div className={`my-task-row${coverTaskId === task.id ? ' my-task-row-cover' : ''}`} key={task.id}>
              <button type="button" className="my-task-open" onClick={() => openBed(task.bedId)}><strong>{task.bedLabel}</strong><span>{task.title}</span><span>{stateLabel[taskDueState(task, now)]} · {timeLabel(task.dueAt)}</span><span>{task.ownerName ?? 'Unassigned'}</span></button>
              {taskActions(task)}
            </div>)}
            {myTasks.actionable.length === 0 && <p className="board-message">No tasks need action right now.</p>}
          </section>
          {myTasks.history.length > 0 && <p className="task-list-history-note">{myTasks.history.length} completed or cancelled task{myTasks.history.length === 1 ? '' : 's'} can be reviewed under Ward → Rounds or in the bed timeline.</p>}
        </div>}
        {showBoard && layout === 'GRID' && <div className="bed-grid">
          {visibleBeds.map((bed) => {
            const state = bedState(bed, now)
            const ownership = bedOwnership(bed)
            const next = bed.tasks.find((task) => task.id === ownership.nextTaskId)
            const waiting = bed.tasks.some((task) => Boolean(coverFor(task.id)))
            return <button type="button" className={`bed-tile state-${state.toLowerCase()}`} key={bed.id} onClick={() => openBed(bed.id)}>
              <span className="bed-tile-top"><strong>{bed.label}</strong><span>{waiting ? 'Waiting for cover' : stateLabel[state]}</span></span>
              <span className="bed-tile-task">{next ? `Next task: ${next.title}` : bed.admissionId ? 'No open task' : 'Available'}</span>
              {bed.admissionId && <span className="bed-tile-owner">Shift bed: {ownership.responsibleNurseName ?? 'No confirmed owner'}</span>}
              {ownership.openTaskOwners.length > 1 && <span className="bed-tile-owner">Open task owners: {ownership.openTaskOwners.join(', ')}</span>}
              <span className="bed-tile-foot">{next ? `${timeLabel(next.dueAt)} · Task: ${next.ownerName ?? 'Unassigned'}` : bed.acuity ? `${bed.acuity} acuity` : 'Empty bed'}</span>
            </button>
          })}
          {visibleBeds.length === 0 && <p className="board-message">No beds match this nurse view.</p>}
        </div>}
        {showBoard && scope === 'WARD' && layout === 'ROUNDS' && <div className="rounds-list">
          <p className="view-description">Tasks grouped by due window for planning a round. Open a row for its bed timeline.</p>
          {rounds.map((group) => <section key={group.label}><h3>{group.label} <span>{group.tasks.length}</span></h3>{group.tasks.map((task) => <button type="button" key={task.id} className="round-row" onClick={() => openBed(task.bedId)}><strong>{task.bedLabel}</strong><span>{task.title}</span><span>{task.ownerName ?? 'Unassigned'}</span><span>{timeLabel(task.dueAt)}</span><em>{stateLabel[taskDueState(task, now)]}</em></button>)}</section>)}
          {rounds.length === 0 && <p className="board-message">No pending rounds in this view.</p>}
        </div>}
      </section>

      {selectedBed && <div className="panel-backdrop" onClick={() => setSelectedBedId(null)}><aside className="bed-panel" role="dialog" aria-modal="true" aria-label={`${selectedBed.label} details`} onClick={(event) => event.stopPropagation()}>
        <div className="panel-head"><div><p className="eyebrow">BED DETAIL</p><h2>{selectedBed.label}</h2></div><button type="button" aria-label="Close bed details" onClick={() => setSelectedBedId(null)}><X size={20} /></button></div>
        <p><strong>Status:</strong> {stateLabel[bedState(selectedBed, now)]}</p>
        <p><strong>Acuity:</strong> {selectedBed.acuity ?? 'Not occupied'}</p>
        {selectedBed.admissionId && <><p><strong>Shift bed responsibility:</strong> {selectedBed.responsibleNurseName ?? 'No confirmed owner'}</p>
          <p><strong>Open task owners:</strong> {bedOwnership(selectedBed).openTaskOwners.join(', ') || 'None'}</p></>}
        <h3>Task timeline</h3>
        {selectedBed.tasks.length === 0 ? <p>No tasks for this bed.</p> : [...selectedBed.tasks].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt)).map((task: BoardTask) => <div className="panel-task" key={task.id}><strong>{task.title}</strong><span>{stateLabel[taskDueState(task, now)]} · {timeLabel(task.dueAt)}</span><span>Owner: {task.ownerName ?? 'Unassigned'}</span>{coverFor(task.id) && <span>Waiting for cover from {coverFor(task.id)?.recipientName}</span>}{task.delayReason && <span>Delay: {task.delayReason}</span>}{taskActions(task)}{task.events && task.events.length > 0 && <div className="task-history"><strong>Activity</strong>{task.events.map((event, index) => <span key={`${task.id}-${index}`}>{event.type} · {timeLabel(event.at)} · {event.actor}{event.reason ? ` · ${event.reason}` : ''}</span>)}</div>}</div>)}
        {selectedBed.admissionId && <div className="patient-boundary"><h3>Authorized patient detail</h3><p>Patient identity is separate from the shared board.</p>{!patient && <button type="button" onClick={() => void revealPatient()}>Show patient details</button>}{patient && <p><strong>{patient.name}</strong><br />MRN: {patient.mrn}{patient.visit && <> · Visit: {patient.visit}</>}</p>}{patientError && <p role="alert">{patientError}</p>}</div>}
        {selectedBed.admissionId && <MedicationWorkspace identity={identity} admissionId={selectedBed.admissionId} />}
      </aside></div>}
    </div>
  )
}
