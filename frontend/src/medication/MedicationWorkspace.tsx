import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Identity } from '../auth/useIdentity'
import { supabase } from '../lib/supabase'
import { medicationErrorMessage, medicationStage, medicationWriteAllowed, pendingDoctorRequests, pendingItemForBed, pendingItemMessage } from './medication'
import type { MedicationConnection } from './medication'
import { loadMedication } from './loadMedication'
import type { MedicationRequest, MedicationSnapshot } from './loadMedication'

const when = (value: string) => new Date(value).toLocaleString()
const replyLabels: Record<string, string> = {
  APPROVED: 'Acknowledged / approved', REJECTED: 'Rejected', COMING_NOW: 'Coming now', SEND_JUNIOR_RESIDENT: 'Send junior resident',
}
const outcomeLabels: Record<string, string> = {
  ADMINISTERED: 'Administered (nurse report)', HELD: 'Held', NOT_ADMINISTERED: 'Not administered', CANCELLED: 'Cancelled',
}

function RequestCard({ request, role, busy, act }: {
  request: MedicationRequest; role: Identity['profile']['role']; busy: boolean;
  act: (id: string, kind: 'REPLY' | 'OUTCOME', value: string) => void
}) {
  const stage = medicationStage({ status: request.status, doctor_reply: request.doctorReply, nurse_outcome: request.nurseOutcome })
  return <article className="medication-card">
    <div className="medication-card-head"><strong><Link to={`/ward?bed=${encodeURIComponent(request.bedLabel)}`}>{request.bedLabel}</Link> · {request.itemLabel}</strong><span>{stage === 'WAITING_FOR_DOCTOR' ? 'Waiting for Doctor' : stage === 'AWAITING_NURSE_REPORT' ? 'Awaiting Nurse report' : 'Reported'}</span></div>
    <p>{request.displayDose} · Requested by {request.requesterName} · {when(request.requestedAt)}</p>
    {request.doctorReply && <p>Doctor response: {replyLabels[request.doctorReply]} · {request.responderName} · {request.respondedAt && when(request.respondedAt)}</p>}
    {request.nurseOutcome && <p>Nurse report: {outcomeLabels[request.nurseOutcome]} · {request.outcomeName} · {request.outcomeAt && when(request.outcomeAt)}</p>}
    {role === 'DOCTOR' && stage === 'WAITING_FOR_DOCTOR' && <div className="medication-actions">
      {Object.entries(replyLabels).map(([value, label]) => <button key={value} type="button" disabled={busy} onClick={() => act(request.id, 'REPLY', value)}>{label}</button>)}
    </div>}
    {role === 'NURSE' && stage === 'AWAITING_NURSE_REPORT' && <div className="medication-actions">
      {Object.entries(outcomeLabels).map(([value, label]) => <button key={value} type="button" disabled={busy} onClick={() => act(request.id, 'OUTCOME', value)}>{label}</button>)}
    </div>}
    <details><summary>Activity history · {request.events.length}</summary><ol className="medication-events">
      {request.events.map((event) => <li key={event.id}>{when(event.at)} · {event.actor} · {event.type}{event.detail ? ` · ${event.detail}` : ''}</li>)}
    </ol></details>
  </article>
}

export default function MedicationWorkspace({ identity, admissionId }: { identity: Identity; admissionId?: string }) {
  const wardId = identity.wardIds[0]
  const [snapshot, setSnapshot] = useState<MedicationSnapshot | null>(null)
  const [catalogId, setCatalogId] = useState('')
  const [reload, setReload] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [live, setLive] = useState<MedicationConnection>('CONNECTING')

  useEffect(() => {
    if (!wardId) return
    let active = true
    void loadMedication(wardId, identity.profile.hospital_id)
      .then((data) => { if (active) { setSnapshot(data); setError(null) } })
      .catch((cause) => { if (active) { setSnapshot(null); setError(medicationErrorMessage(cause, 'Requests could not be loaded.')) } })
    return () => { active = false }
  }, [wardId, identity.profile.hospital_id, reload])

  useEffect(() => {
    if (!wardId || !supabase) return
    const client = supabase
    setLive('CONNECTING')
    const channel = client.channel(`medication:${wardId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'medication_requests', filter: `ward_id=eq.${wardId}` }, () => setReload((n) => n + 1))
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') { setLive('LIVE'); setReload((n) => n + 1) }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') setLive('RECONNECTING')
      })
    return () => { void client.removeChannel(channel) }
  }, [wardId])

  const submit = async () => {
    if (!supabase || !admissionId || !catalogId || !medicationWriteAllowed(live, busy)) return
    if (pendingItemForBed(snapshot?.requests ?? [], admissionId, catalogId)) { setError(pendingItemMessage); return }
    setBusy(true); setError(null); setMessage(null)
    try {
      const result = await supabase.rpc('request_medication_communication', { p_admission_id: admissionId, p_catalog_id: catalogId })
      if (result.error) throw result.error
      setMessage('Fictional communication request sent to the Doctor queue.'); setCatalogId(''); setReload((n) => n + 1)
    } catch (cause) { setError(medicationErrorMessage(cause)) }
    finally { setBusy(false) }
  }
  const act = async (id: string, kind: 'REPLY' | 'OUTCOME', value: string) => {
    if (!supabase || !medicationWriteAllowed(live, busy)) return
    if (!window.confirm(kind === 'REPLY'
      ? `Record the fictional Doctor response "${replyLabels[value]}"? This does not record administration.`
      : `Record the Nurse report "${outcomeLabels[value]}"?`)) return
    setBusy(true); setError(null); setMessage(null)
    try {
      const result = kind === 'REPLY'
        ? await supabase.rpc('respond_medication_communication', { p_request_id: id, p_reply: value })
        : await supabase.rpc('report_medication_outcome', { p_request_id: id, p_outcome: value })
      if (result.error) throw result.error
      setMessage(kind === 'REPLY' ? 'Doctor response recorded. Nurse outcome is separate.' : 'Nurse report recorded.'); setReload((n) => n + 1)
    } catch (cause) { setError(medicationErrorMessage(cause, 'Response could not be saved. Refresh and try again.')) }
    finally { setBusy(false) }
  }

  const requests = snapshot?.requests.filter((request) => !admissionId || request.admissionId === admissionId) ?? []
  const pendingSelected = admissionId && catalogId ? pendingItemForBed(requests, admissionId, catalogId) : false
  const shown = identity.profile.role === 'DOCTOR' && !admissionId ? pendingDoctorRequests(requests) : requests
  return <section className={admissionId ? 'medication-detail' : 'medication-page'}>
    {!admissionId && <><p className="eyebrow">FICTIONAL COMMUNICATION</p><h1>Doctor requests</h1>
      <p className="intro">Review ward messages and record a reply. Approval is a communication response, not a prescription or proof of medication safety.</p></>}
    {admissionId && <><h3>Medication communication</h3><p className="view-description">Fictional workflow. A Doctor response and a Nurse-reported outcome are separate records.</p></>}
    {error && <p className="assignment-error" role="alert">{error}</p>}
    {!wardId && <p role="alert">No ward access is configured for this account.</p>}
    {wardId && <p className="medication-connection" role="status">Connection: {live === 'LIVE' ? 'Live' : live === 'CONNECTING' ? 'Connecting' : 'Reconnecting'}
      {live !== 'LIVE' && <> · Changes are paused until live updates return. <button type="button" onClick={() => setReload((n) => n + 1)}>Refresh</button></>}</p>}
    {message && <p className="action-message" role="status">{message}</p>}
    {identity.profile.role === 'NURSE' && admissionId && <div className="medication-create">
      <label>Catalog item <select value={catalogId} onChange={(event) => { setCatalogId(event.target.value); setError(null) }}>
        <option value="">Choose a fictional item</option>
        {snapshot?.items.map((item) => <option key={item.id} value={item.id}>{item.label} · {item.displayDose}</option>)}
      </select></label><button type="button" disabled={!catalogId || pendingSelected || !medicationWriteAllowed(live, busy)} onClick={() => void submit()}>Send request</button>
      {pendingSelected && <p className="medication-pending-note" role="status">{pendingItemMessage}</p>}
    </div>}
    {!snapshot && !error && <p>Loading requests…</p>}
    {snapshot && <><div className="medication-list">{shown.map((request) => <RequestCard key={request.id} request={request} role={identity.profile.role} busy={!medicationWriteAllowed(live, busy)} act={(...args) => void act(...args)} />)}</div>
      {shown.length === 0 && <p className="board-message">{identity.profile.role === 'DOCTOR' ? 'No pending Doctor requests.' : 'No requests for this bed.'}</p>}
      {identity.profile.role === 'DOCTOR' && snapshot.requests.length > shown.length && <details><summary>Responded and reported history · {snapshot.requests.length - shown.length}</summary>
        <div className="medication-list">{snapshot.requests.filter((request) => request.status !== 'PENDING').map((request) => <RequestCard key={request.id} request={request} role={identity.profile.role} busy={!medicationWriteAllowed(live, busy)} act={(...args) => void act(...args)} />)}</div>
      </details>}</>}
  </section>
}
