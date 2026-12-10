import { useEffect, useState } from 'react'
import type { Identity } from '../auth/useIdentity'
import { supabase } from '../lib/supabase'
import { normalizeTemplateInput } from './demo'

type Template = { id: string; title: string; category: string; interval_minutes: number | null; priority: string; estimated_minutes: number; is_active: boolean }
type Admission = { id: string; bed: string }
type Override = { admission_id: string; template_id: string; is_paused: boolean; interval_minutes: number | null; note: string | null }

export default function AdminControls({ identity }: { identity: Identity }) {
  const [wardId, setWardId] = useState<string | null>(null)
  const [templates, setTemplates] = useState<Template[]>([])
  const [admissions, setAdmissions] = useState<Admission[]>([])
  const [overrides, setOverrides] = useState<Override[]>([])
  const [offset, setOffset] = useState(0)
  const [reload, setReload] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [templateId, setTemplateId] = useState('')
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [interval, setIntervalMinutes] = useState(240)
  const [effort, setEffort] = useState(8)
  const [priority, setPriority] = useState('ROUTINE')
  const [active, setActive] = useState(true)
  const [admissionId, setAdmissionId] = useState('')
  const [overrideTemplateId, setOverrideTemplateId] = useState('')
  const [paused, setPaused] = useState(false)
  const [overrideInterval, setOverrideInterval] = useState('')
  const [note, setNote] = useState('')
  const [resetText, setResetText] = useState('')

  useEffect(() => {
    if (!supabase) return
    const client = supabase
    let mounted = true
    void (async () => {
      const wardResult = identity.wardIds[0] ? null : await client.from('wards').select('id')
        .eq('hospital_id', identity.profile.hospital_id).limit(1).maybeSingle()
      if (wardResult?.error) throw wardResult.error
      const selectedWard = identity.wardIds[0] ?? wardResult?.data?.id
      if (!selectedWard) throw new Error('No ward is configured for this Admin.')
      const [templateResult, admissionResult, placementResult, bedResult, overrideResult, clockResult] = await Promise.all([
        client.from('task_templates').select('id,title,category,interval_minutes,priority,estimated_minutes,is_active').eq('ward_id', selectedWard).order('title'),
        client.from('admissions').select('id').eq('ward_id', selectedWard).eq('status', 'ACTIVE'),
        client.from('bed_assignments').select('admission_id,bed_id').eq('ward_id', selectedWard).is('assigned_until', null),
        client.from('beds').select('id,label').eq('ward_id', selectedWard),
        client.from('admission_task_overrides').select('admission_id,template_id,is_paused,interval_minutes,note').eq('ward_id', selectedWard),
        client.from('demo_settings').select('time_offset_minutes').eq('ward_id', selectedWard).maybeSingle(),
      ])
      for (const result of [templateResult, admissionResult, placementResult, bedResult, overrideResult, clockResult]) if (result.error) throw result.error
      const beds = new Map((bedResult.data ?? []).map((bed) => [bed.id, bed.label]))
      const locations = (placementResult.data ?? []).filter((row) => (admissionResult.data ?? []).some((admission) => admission.id === row.admission_id))
        .map((row) => ({ id: row.admission_id, bed: beds.get(row.bed_id) ?? 'Bed' })).sort((a, b) => a.bed.localeCompare(b.bed))
      if (!mounted) return
      setWardId(selectedWard); setTemplates(templateResult.data ?? []); setAdmissions(locations)
      setOverrides(overrideResult.data ?? []); setOffset(clockResult.data?.time_offset_minutes ?? 0); setError(null)
    })().catch((cause) => { if (mounted) setError(cause instanceof Error ? cause.message : 'Admin controls could not be loaded.') })
    return () => { mounted = false }
  }, [identity, reload])

  const chooseTemplate = (id: string) => {
    setTemplateId(id)
    const item = templates.find((template) => template.id === id)
    setTitle(item?.title ?? ''); setCategory(item?.category ?? '')
    setIntervalMinutes(item?.interval_minutes ?? 240); setEffort(item?.estimated_minutes ?? 8)
    setPriority(item?.priority ?? 'ROUTINE'); setActive(item?.is_active ?? true)
  }
  const chooseOverride = (admission: string, template: string) => {
    setAdmissionId(admission); setOverrideTemplateId(template)
    const existing = overrides.find((item) => item.admission_id === admission && item.template_id === template)
    setPaused(existing?.is_paused ?? false); setOverrideInterval(existing?.interval_minutes?.toString() ?? '')
    setNote(existing?.note ?? '')
  }
  const saveTemplate = async () => {
    if (!supabase || !wardId || busy) return
    setBusy(true); setError(null); setMessage(null)
    try {
      const input = normalizeTemplateInput(title, category, interval, effort)
      const result = await supabase.rpc('save_ward_task_template', {
        p_ward_id: wardId, p_template_id: templateId || null, p_title: input.title, p_category: input.category,
        p_interval_minutes: input.intervalMinutes, p_priority: priority,
        p_estimated_minutes: input.estimatedMinutes, p_is_active: active,
      })
      if (result.error) throw result.error
      setMessage('Template saved. Existing task occurrences and history are unchanged.')
      setReload((value) => value + 1)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Template could not be saved.') }
    finally { setBusy(false) }
  }
  const saveOverride = async () => {
    if (!supabase || !admissionId || !overrideTemplateId || busy) return
    setBusy(true); setError(null); setMessage(null)
    try {
      const minutes = overrideInterval.trim() ? Number(overrideInterval) : null
      if (minutes !== null && (!Number.isInteger(minutes) || minutes < 1)) throw new Error('Override interval must be a positive whole number.')
      const result = await supabase.rpc('save_admission_task_override', {
        p_admission_id: admissionId, p_template_id: overrideTemplateId,
        p_is_paused: paused, p_interval_minutes: minutes, p_note: note,
      })
      if (result.error) throw result.error
      setMessage('Admission rule saved for future occurrences.')
      setReload((value) => value + 1)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Admission rule could not be saved.') }
    finally { setBusy(false) }
  }
  const saveClock = async (minutes: number) => {
    if (!supabase || !wardId || busy) return
    setBusy(true); setError(null); setMessage(null)
    try {
      const result = await supabase.rpc('set_ward_demo_offset', { p_ward_id: wardId, p_minutes: minutes })
      if (result.error) throw result.error
      setOffset(minutes); setMessage(`Demo display clock set ${minutes} minutes ahead. Stored event times are unchanged.`)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Demo clock could not be changed.') }
    finally { setBusy(false) }
  }
  const resetDemo = async () => {
    if (!supabase || !wardId || resetText !== 'RESET' || busy) return
    setBusy(true); setError(null); setMessage(null)
    try {
      const result = await supabase.rpc('reset_fictional_ward', { p_ward_id: wardId })
      if (result.error) throw result.error
      window.location.reload()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Fictional ward reset could not be completed.') }
    finally { setBusy(false) }
  }

  return <section className="admin-controls" aria-label="Admin ward controls">
    <p className="eyebrow">ADMIN WARD CONTROLS</p><h2>Recurring rules and demo state</h2>
    <p>Template and admission changes affect future task occurrences. The demo clock changes due displays only.</p>
    {error && <p className="assignment-error" role="alert">{error}</p>}
    {message && <p className="action-message" role="status">{message}</p>}
    <div className="admin-control-grid">
      <section className="assignment-card"><h3>Task template</h3>
        <label>Template <select value={templateId} onChange={(event) => chooseTemplate(event.target.value)}><option value="">New template</option>{templates.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
        <label>Title <input value={title} maxLength={100} onChange={(event) => setTitle(event.target.value)} /></label>
        <label>Category <input value={category} maxLength={40} onChange={(event) => setCategory(event.target.value)} /></label>
        <label>Repeat every minutes <input type="number" min="1" value={interval} onChange={(event) => setIntervalMinutes(Number(event.target.value))} /></label>
        <label>Estimated minutes <input type="number" min="1" value={effort} onChange={(event) => setEffort(Number(event.target.value))} /></label>
        <label>Priority <select value={priority} onChange={(event) => setPriority(event.target.value)}><option value="ROUTINE">Routine</option><option value="HIGH">High</option><option value="CRITICAL">Critical</option></select></label>
        <label className="admin-check"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} /> Active for future occurrences</label>
        <button type="button" disabled={busy || !wardId} onClick={() => void saveTemplate()}>Save template</button>
      </section>
      <section className="assignment-card"><h3>Admission exception</h3>
        <label>Bed <select value={admissionId} onChange={(event) => chooseOverride(event.target.value, overrideTemplateId)}><option value="">Choose bed</option>{admissions.map((item) => <option key={item.id} value={item.id}>{item.bed}</option>)}</select></label>
        <label>Template <select value={overrideTemplateId} onChange={(event) => chooseOverride(admissionId, event.target.value)}><option value="">Choose template</option>{templates.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
        <label className="admin-check"><input type="checkbox" checked={paused} onChange={(event) => setPaused(event.target.checked)} /> Pause future occurrences for this admission</label>
        <label>Repeat every minutes (blank uses ward rule) <input type="number" min="1" value={overrideInterval} onChange={(event) => setOverrideInterval(event.target.value)} /></label>
        <label>Note <input value={note} maxLength={250} onChange={(event) => setNote(event.target.value)} /></label>
        <button type="button" disabled={busy || !admissionId || !overrideTemplateId} onClick={() => void saveOverride()}>Save admission rule</button>
      </section>
      <section className="assignment-card"><h3>Presentation clock</h3>
        <p>Current display offset: {offset} minutes. Task and activity timestamps remain stored in real time.</p>
        <div className="admin-clock-actions">{[0, 30, 60, 120, 240].map((minutes) => <button key={minutes} type="button" disabled={busy || !wardId} onClick={() => void saveClock(minutes)}>{minutes === 0 ? 'Real time' : `+${minutes} min`}</button>)}</div>
      </section>
      <section className="assignment-card admin-reset"><h3>Reset fictional ward</h3>
        <p>Rebuilds the known 10-account scenario: 41 beds, 21 admissions, 42 open tasks, four pending Doctor requests, and a fresh shift. This erases fictional task, cover, and communication history, while retaining the test Auth accounts. It refuses any project outside the exact fictional roster.</p>
        <label>Type RESET to confirm <input value={resetText} onChange={(event) => setResetText(event.target.value)} /></label>
        <button type="button" disabled={busy || !wardId || resetText !== 'RESET'} onClick={() => void resetDemo()}>Reset fictional ward</button>
      </section>
    </div>
  </section>
}
