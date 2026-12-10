import { useEffect, useMemo, useState } from 'react'
import { Activity, BedDouble, ClipboardList, Radio, RefreshCw, X } from 'lucide-react'
import type { Identity } from '../auth/useIdentity'
import { supabase } from '../lib/supabase'
import { bedState, boardLayouts, filterBeds, groupRounds, summarizeWard, taskDueState } from './board'
import type { BoardBed, BoardLayout, BoardTask } from './board'
import { demoSessionBeds, saveDemoSessionBeds } from './demo'
import { loadPatientDetail, loadWard } from './loadWard'
import { applyDemoTaskAction, taskListSections } from './taskFlow'

type Props = {
  identity: Identity | null
  demoNurseId: string | null
  scope: 'WARD' | 'MY'
  selectedNurse: string | null
  onSelectNurse: (id: string | null) => void
}

const stateLabel: Record<string, string> = {
  EMPTY: 'Empty', OVERDUE: 'Overdue', DUE_SOON: 'Due soon', DELAYED: 'Delayed', UPCOMING: 'Upcoming', DONE: 'Done', CANCELLED: 'Cancelled', CLEAR: 'All clear',
}
const timeLabel = (iso: string) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date(iso))

export default function WardBoard({ identity, demoNurseId, scope, selectedNurse, onSelectNurse }: Props) {
  const [beds, setBeds] = useState<BoardBed[]>(() => demoSessionBeds())
  const [covers, setCovers] = useState(0)
  const [wardId, setWardId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [layout, setLayout] = useState<BoardLayout>(scope === 'MY' ? 'LIST' : 'GRID')
  const [selectedBedId, setSelectedBedId] = useState<string | null>(null)
  const [patient, setPatient] = useState<{ name: string; mrn: string; visit: string | null } | null>(null)
  const [patientError, setPatientError] = useState<string | null>(null)
  const [now, setNow] = useState(Date.now())
  const [busyTask, setBusyTask] = useState<string | null>(null)
  const [delayReason, setDelayReason] = useState('Busy with emergency')
  const [actionMessage, setActionMessage] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => { setLayout(scope === 'MY' ? 'LIST' : 'GRID') }, [scope])

  useEffect(() => {
    if (!identity) {
      setBeds(demoSessionBeds())
      setCovers(0)
      setWardId(null)
      setError(null)
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    setError(null)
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
        setCovers(result.coverRequests)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Ward data could not be loaded.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void refresh()
    return () => { active = false }
  }, [identity, reload])

  const effectiveNurse = scope === 'MY' ? (identity?.profile.id ?? demoNurseId) : selectedNurse
  const visibleBeds = useMemo(() => filterBeds(beds, effectiveNurse), [beds, effectiveNurse])
  const summary = useMemo(() => summarizeWard(beds, now, covers), [beds, now, covers])
  const rounds = useMemo(() => groupRounds(visibleBeds, now), [visibleBeds, now])
  const myTasks = useMemo(() => taskListSections(visibleBeds, now), [visibleBeds, now])
  const selectedBed = beds.find((bed) => bed.id === selectedBedId) ?? null
  const nurses = summary.workload

  useEffect(() => {
    if (!selectedBedId) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelectedBedId(null) }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedBedId])

  const openBed = (id: string) => { setSelectedBedId(id); setPatient(null); setPatientError(null) }
  const revealPatient = async () => {
    if (!identity || !wardId || !selectedBed?.admissionId) return
    setPatientError(null)
    try { setPatient(await loadPatientDetail(selectedBed.admissionId)) }
    catch (cause) { setPatientError(cause instanceof Error ? cause.message : 'Patient detail could not be loaded.') }
  }
  const canAct = (task: BoardTask) => {
    const actorId = identity ? (identity.profile.role === 'NURSE' ? identity.profile.id : null) : demoNurseId
    return Boolean(actorId && task.ownerId === actorId && (task.status === 'PENDING' || task.status === 'DELAYED'))
  }
  const actOnTask = async (task: BoardTask, action: 'DONE' | 'DELAYED') => {
    if (!canAct(task) || busyTask) return
    setBusyTask(task.id)
    setActionMessage(null)
    try {
      if (identity) {
        if (!supabase) throw new Error('Supabase is not configured')
        const { error: actionError } = await supabase.rpc('act_on_task', {
          p_task_id: task.id, p_action: action, p_reason: action === 'DELAYED' ? delayReason : null,
        })
        if (actionError) throw actionError
        setReload((value) => value + 1)
      } else {
        setBeds((current) => {
          const updated = applyDemoTaskAction(current, task.id, action, new Date().toISOString(), action === 'DELAYED' ? delayReason : undefined)
          saveDemoSessionBeds(updated)
          return updated
        })
        setNow(Date.now())
      }
      setActionMessage(`${task.title} marked ${action === 'DONE' ? 'done' : 'delayed'}.${identity ? '' : ' Saved in this demo tab only; Supabase was not changed.'}`)
    } catch (cause) {
      setActionMessage(cause instanceof Error ? cause.message : 'Task update could not be saved.')
    } finally { setBusyTask(null) }
  }
  const taskActions = (task: BoardTask) => canAct(task) && <div className="task-actions">
    <button type="button" disabled={busyTask !== null} onClick={() => void actOnTask(task, 'DONE')}>Done</button>
    {task.status === 'PENDING' && <><select aria-label={`Delay reason for ${task.title}`} value={delayReason} onChange={(event) => setDelayReason(event.target.value)}>
      <option>Busy with emergency</option><option>Waiting for supplies</option><option>Patient unavailable</option>
    </select><button type="button" disabled={busyTask !== null} onClick={() => void actOnTask(task, 'DELAYED')}>Delay</button></>}
  </div>
  const info = [
    { label: 'Due soon', value: summary.dueSoon, icon: ClipboardList },
    { label: 'Overdue', value: summary.overdue, icon: Activity },
    { label: 'Cover requests', value: summary.coverRequests, icon: Radio },
    { label: 'Occupied beds', value: `${summary.occupied}/${summary.totalBeds}`, icon: BedDouble },
  ]

  return (
    <>
      <section className="welcome ward-welcome">
        <p className="eyebrow">{identity ? 'AUTHORIZED WARD VIEW' : 'FICTIONAL DEMO SNAPSHOT'}</p>
        <h1>{scope === 'MY' ? 'My Tasks' : 'Ward overview'}</h1>
        <p className="intro">{identity ? 'Current ward locations and work. Patient identity appears only after an authorized detail request.' : 'A fictional 41-bed ward showing how the board will work.'}</p>
      </section>

      <section className="quick-grid" aria-label="Ward quick information">
        {info.map(({ label, value, icon: Icon }) => <article className="quick-card" key={label}><div className="quick-card-icon"><Icon size={18} aria-hidden="true" /></div><p>{label}</p><strong>{value}</strong></article>)}
      </section>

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
            {identity && <button type="button" className="refresh-button" onClick={() => setReload((value) => value + 1)} aria-label="Refresh ward data"><RefreshCw size={17} /></button>}
          </div>
        </div>
        <div className="workload-row" aria-label="Nurse workload counts">
          {nurses.map((nurse) => <span key={nurse.ownerId}>{nurse.ownerName}: <strong>{nurse.count} pending</strong></span>)}
          {nurses.length === 0 && <span>No nurse-owned tasks yet</span>}
        </div>
        {loading && <p className="board-message">Loading ward…</p>}
        {error && <p className="board-message" role="alert">{error} <button type="button" onClick={() => setReload((value) => value + 1)}>Retry</button></p>}
        {actionMessage && <p className="action-message" role="status">{actionMessage}</p>}
        {!identity && demoNurseId && <p className="demo-task-note">Demo task changes stay in this browser tab, including after refresh. They do not update Supabase.</p>}
        {!loading && !error && scope === 'MY' && layout === 'LIST' && <div className="my-task-list">
          <section className="task-list-section" aria-label="Tasks needing action">
            <div className="task-list-heading"><h3>Needs action <span>{myTasks.actionable.length}</span></h3><p>Your open tasks, most urgent first. Done and Delay are available here.</p></div>
            {myTasks.actionable.map((task) => <div className="my-task-row" key={task.id}>
              <button type="button" className="my-task-open" onClick={() => openBed(task.bedId)}><strong>{task.bedLabel}</strong><span>{task.title}</span><span>{stateLabel[taskDueState(task, now)]} · {timeLabel(task.dueAt)}</span><span>{task.ownerName ?? 'Unassigned'}</span></button>
              {taskActions(task)}
            </div>)}
            {myTasks.actionable.length === 0 && <p className="board-message">No tasks need action right now.</p>}
          </section>
          {myTasks.history.length > 0 && <p className="task-list-history-note">{myTasks.history.length} completed or cancelled task{myTasks.history.length === 1 ? '' : 's'} can be reviewed under Ward → Rounds or in the bed timeline.</p>}
        </div>}
        {!loading && !error && layout === 'GRID' && <div className="bed-grid">
          {visibleBeds.map((bed) => {
            const state = bedState(bed, now)
            const next = [...bed.tasks].filter((task) => task.status === 'PENDING').sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt))[0]
            return <button type="button" className={`bed-tile state-${state.toLowerCase()}`} key={bed.id} onClick={() => openBed(bed.id)}>
              <span className="bed-tile-top"><strong>{bed.label}</strong><span>{stateLabel[state]}</span></span>
              <span className="bed-tile-task">{next ? next.title : bed.admissionId ? 'No pending task' : 'Available'}</span>
              <span className="bed-tile-foot">{next ? `${timeLabel(next.dueAt)} · ${next.ownerName ?? 'Unassigned'}` : bed.acuity ? `${bed.acuity} acuity` : 'Empty bed'}</span>
            </button>
          })}
          {visibleBeds.length === 0 && <p className="board-message">No beds match this nurse view.</p>}
        </div>}
        {!loading && !error && scope === 'WARD' && layout === 'ROUNDS' && <div className="rounds-list">
          <p className="view-description">Tasks grouped by due window for planning a round. Open a row for its bed timeline.</p>
          {rounds.map((group) => <section key={group.label}><h3>{group.label} <span>{group.tasks.length}</span></h3>{group.tasks.map((task) => <button type="button" key={task.id} className="round-row" onClick={() => openBed(task.bedId)}><strong>{task.bedLabel}</strong><span>{task.title}</span><span>{task.ownerName ?? 'Unassigned'}</span><span>{timeLabel(task.dueAt)}</span><em>{stateLabel[taskDueState(task, now)]}</em></button>)}</section>)}
          {rounds.length === 0 && <p className="board-message">No pending rounds in this view.</p>}
        </div>}
      </section>

      {selectedBed && <div className="panel-backdrop" onClick={() => setSelectedBedId(null)}><aside className="bed-panel" role="dialog" aria-modal="true" aria-label={`${selectedBed.label} details`} onClick={(event) => event.stopPropagation()}>
        <div className="panel-head"><div><p className="eyebrow">BED DETAIL</p><h2>{selectedBed.label}</h2></div><button type="button" aria-label="Close bed details" onClick={() => setSelectedBedId(null)}><X size={20} /></button></div>
        <p><strong>Status:</strong> {stateLabel[bedState(selectedBed, now)]}</p>
        <p><strong>Acuity:</strong> {selectedBed.acuity ?? 'Not occupied'}</p>
        <h3>Task timeline</h3>
        {selectedBed.tasks.length === 0 ? <p>No tasks for this bed.</p> : [...selectedBed.tasks].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt)).map((task: BoardTask) => <div className="panel-task" key={task.id}><strong>{task.title}</strong><span>{stateLabel[taskDueState(task, now)]} · {timeLabel(task.dueAt)}</span><span>Owner: {task.ownerName ?? 'Unassigned'}</span>{task.delayReason && <span>Delay: {task.delayReason}</span>}{taskActions(task)}{task.events && task.events.length > 0 && <div className="task-history"><strong>Activity</strong>{task.events.map((event, index) => <span key={`${task.id}-${index}`}>{event.type} · {timeLabel(event.at)} · {event.actor}{event.reason ? ` · ${event.reason}` : ''}</span>)}</div>}</div>)}
        {identity && selectedBed.admissionId && <div className="patient-boundary"><h3>Authorized patient detail</h3><p>Patient identity is separate from the shared board.</p>{!patient && <button type="button" onClick={() => void revealPatient()}>Show patient details</button>}{patient && <p><strong>{patient.name}</strong><br />MRN: {patient.mrn}{patient.visit && <> · Visit: {patient.visit}</>}</p>}{patientError && <p role="alert">{patientError}</p>}</div>}
      </aside></div>}
    </>
  )
}
