import { useEffect, useMemo, useState } from 'react'
import { Activity, BedDouble, ClipboardList, Radio, RefreshCw, X } from 'lucide-react'
import type { Identity } from '../auth/useIdentity'
import { supabase } from '../lib/supabase'
import { bedState, filterBeds, groupRounds, summarizeWard, taskDueState } from './board'
import type { BoardBed, BoardTask } from './board'
import { demoBeds } from './demo'
import { loadPatientDetail, loadWard } from './loadWard'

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
  const [beds, setBeds] = useState<BoardBed[]>(() => demoBeds())
  const [covers, setCovers] = useState(0)
  const [wardId, setWardId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [layout, setLayout] = useState<'GRID' | 'ROUNDS'>('GRID')
  const [selectedBedId, setSelectedBedId] = useState<string | null>(null)
  const [patient, setPatient] = useState<{ name: string; mrn: string; visit: string | null } | null>(null)
  const [patientError, setPatientError] = useState<string | null>(null)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!identity) {
      setBeds(demoBeds())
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

  const effectiveNurse = scope === 'MY' ? (selectedNurse ?? demoNurseId ?? identity?.profile.id ?? null) : selectedNurse
  const visibleBeds = useMemo(() => filterBeds(beds, effectiveNurse), [beds, effectiveNurse])
  const summary = useMemo(() => summarizeWard(beds, now, covers), [beds, now, covers])
  const rounds = useMemo(() => groupRounds(visibleBeds, now), [visibleBeds, now])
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
            <label htmlFor="nurse-filter">Nurse view</label>
            <select id="nurse-filter" value={selectedNurse ?? ''} onChange={(event) => onSelectNurse(event.target.value || null)}>
              <option value="">{scope === 'MY' ? 'My work' : 'All nurses'}</option>
              {nurses.map((nurse) => <option key={nurse.ownerId} value={nurse.ownerId}>{nurse.ownerName}</option>)}
            </select>
            <div className="segmented" aria-label="Board layout">
              <button type="button" aria-pressed={layout === 'GRID'} onClick={() => setLayout('GRID')}>Bed grid</button>
              <button type="button" aria-pressed={layout === 'ROUNDS'} onClick={() => setLayout('ROUNDS')}>Rounds</button>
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
        {!loading && !error && layout === 'ROUNDS' && <div className="rounds-list">
          {rounds.map((group) => <section key={group.label}><h3>{group.label} <span>{group.tasks.length}</span></h3>{group.tasks.map((task) => <button type="button" key={task.id} className="round-row" onClick={() => openBed(task.bedId)}><strong>{task.bedLabel}</strong><span>{task.title}</span><span>{task.ownerName ?? 'Unassigned'}</span><span>{timeLabel(task.dueAt)}</span><em>{stateLabel[taskDueState(task, now)]}</em></button>)}</section>)}
          {rounds.length === 0 && <p className="board-message">No pending rounds in this view.</p>}
        </div>}
      </section>

      {selectedBed && <div className="panel-backdrop" onClick={() => setSelectedBedId(null)}><aside className="bed-panel" role="dialog" aria-modal="true" aria-label={`${selectedBed.label} details`} onClick={(event) => event.stopPropagation()}>
        <div className="panel-head"><div><p className="eyebrow">BED DETAIL</p><h2>{selectedBed.label}</h2></div><button type="button" aria-label="Close bed details" onClick={() => setSelectedBedId(null)}><X size={20} /></button></div>
        <p><strong>Status:</strong> {stateLabel[bedState(selectedBed, now)]}</p>
        <p><strong>Acuity:</strong> {selectedBed.acuity ?? 'Not occupied'}</p>
        <h3>Task timeline</h3>
        {selectedBed.tasks.length === 0 ? <p>No tasks for this bed.</p> : selectedBed.tasks.map((task: BoardTask) => <div className="panel-task" key={task.id}><strong>{task.title}</strong><span>{stateLabel[taskDueState(task, now)]} · {timeLabel(task.dueAt)}</span><span>Owner: {task.ownerName ?? 'Unassigned'}</span></div>)}
        {identity && selectedBed.admissionId && <div className="patient-boundary"><h3>Authorized patient detail</h3><p>Patient identity is separate from the shared board.</p>{!patient && <button type="button" onClick={() => void revealPatient()}>Show patient details</button>}{patient && <p><strong>{patient.name}</strong><br />MRN: {patient.mrn}{patient.visit && <> · Visit: {patient.visit}</>}</p>}{patientError && <p role="alert">{patientError}</p>}</div>}
      </aside></div>}
    </>
  )
}
