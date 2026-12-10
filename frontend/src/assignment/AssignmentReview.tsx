import { useEffect, useMemo, useState } from 'react'
import type { Identity } from '../auth/useIdentity'
import { supabase } from '../lib/supabase'
import { editPlan, planLoads, requestRecommendation } from './assignment'
import type { PlanItem, Recommendation } from './assignment'
import { demoAssignment, loadAssignment } from './loadAssignment'
import type { AssignmentContext } from './loadAssignment'

export default function AssignmentReview({ identity }: { identity: Identity | null }) {
  const [context, setContext] = useState<AssignmentContext | null>(null)
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null)
  const [draft, setDraft] = useState<PlanItem[]>([])
  const [reviewId, setReviewId] = useState<string | null>(null)
  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(null)
  const [confirmedAt, setConfirmedAt] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setError(null); setRecommendation(null); setDraft([]); setReviewId(null)
    if (!identity) { setContext(demoAssignment()); return }
    setContext(null)
    void loadAssignment(identity, selectedShiftId).then((loaded) => { if (active) { setContext(loaded); setConfirmedAt(loaded.lastConfirmed) } })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Shift review could not be loaded.') })
    return () => { active = false }
  }, [identity, selectedShiftId])

  const current = useMemo(() => context?.admissions.filter((item) => item.currentOwnerId)
    .map((item) => ({ admission_id: item.id, nurse_id: item.currentOwnerId! })) ?? [], [context])
  const currentLoads = context && recommendation ? planLoads(context.nurses, current, recommendation.admission_loads) : []
  const draftLoads = context && recommendation ? planLoads(context.nurses, draft, recommendation.admission_loads) : []
  const nameOf = (id: string | null) => context?.nurses.find((nurse) => nurse.id === id)?.name ?? 'Unassigned'

  const suggest = async () => {
    if (!context || busy) return
    setBusy(true); setError(null); setMessage(null); setRecommendation(null); setDraft([]); setReviewId(null)
    try {
      const proposal = await requestRecommendation(context)
      if (proposal.assignments.length !== context.admissions.length) throw new Error('Recommendation did not cover every occupied bed.')
      if (identity) {
        if (!supabase || !context.shiftId) throw new Error('Shift data is unavailable.')
        const result = await supabase.rpc('save_shift_proposal', {
          p_shift_id: context.shiftId, p_proposed: proposal.assignments, p_basis: proposal.basis,
        })
        if (result.error) throw result.error
        setReviewId(result.data as string)
      }
      setRecommendation(proposal); setDraft(proposal.assignments)
      setMessage(identity ? 'Proposal saved for review. Assignments are unchanged.' : 'Proposal ready. Current assignments are unchanged.')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Recommendation could not be prepared.') }
    finally { setBusy(false) }
  }

  const confirm = async () => {
    if (!context || !recommendation || busy || draft.length !== context.admissions.length) return
    setBusy(true); setError(null); setMessage(null)
    try {
      let when = new Date().toISOString()
      if (identity) {
        if (!supabase || !reviewId) throw new Error('Save a proposal before confirmation.')
        const result = await supabase.rpc('confirm_shift_assignments', { p_review_id: reviewId, p_confirmed: draft })
        if (result.error) throw result.error
        when = (result.data as { confirmed_at: string }).confirmed_at
        try { setContext(await loadAssignment(identity, context.shiftId)) }
        catch { setMessage('Assignments were confirmed, but the refreshed shift view could not be loaded. Refresh this page to check the current owners.') }
      } else {
        // Local demo review only. No Supabase session is used by a demo role.
        setContext({ ...context, admissions: context.admissions.map((item) => ({
          ...item, currentOwnerId: draft.find((entry) => entry.admission_id === item.id)?.nurse_id ?? item.currentOwnerId,
        })) })
      }
      setConfirmedAt(when); setReviewId(null); setRecommendation(null); setDraft([])
      setMessage((previous) => previous ?? (identity ? 'Shift assignments confirmed and task owners updated.' : 'Shift review confirmed for this demo session.'))
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Confirmation could not be saved.') }
    finally { setBusy(false) }
  }

  return <section className="assignment-page">
    <p className="eyebrow">SHIFT ASSIGNMENT REVIEW</p>
    <h1>Workload suggestion</h1>
    <p className="intro">Compare estimated work, adjust the proposal, then confirm. This is a coordination estimate for staff review.</p>
    {error && <p className="assignment-error" role="alert">{error}</p>}
    {message && <p className="action-message" role="status">{message}</p>}
    {!context && !error && <p className="board-message">Loading shift work…</p>}
    {context && <>
      <div className="assignment-toolbar">
        <div><strong>{context.shiftLabel}</strong><p>{context.admissions.length} occupied beds · {context.nurses.length} participating nurse{context.nurses.length === 1 ? '' : 's'}</p>
          {identity && <label className="assignment-shift-select">Review shift <select value={context.shiftId ?? ''} onChange={(event) => setSelectedShiftId(event.target.value)}>
            {context.shifts.map((shift) => <option value={shift.id} key={shift.id}>{shift.status} · {new Date(shift.starts_at).toLocaleString()}</option>)}
          </select></label>}
        </div>
        <button type="button" disabled={busy || context.admissions.length === 0} onClick={() => void suggest()}>{busy ? 'Working…' : 'Suggest workload split'}</button>
      </div>
      {confirmedAt && <p className="assignment-confirmed">Last confirmed {new Date(confirmedAt).toLocaleString()}{identity ? ` by ${context.lastConfirmedBy === identity.profile.id ? identity.profile.full_name : 'an Admin'}` : ' in this demo screen'}</p>}
      {context.nurses.length < 2 && <p className="assignment-note">Only one Nurse is participating in this shift. Review the assigned beds and confirm when ready.</p>}
      {recommendation && <>
        <p className="assignment-note">{recommendation.basis}. Current spread: {recommendation.current_imbalance_minutes} min. Suggested spread: {recommendation.recommended_imbalance_minutes} min. These are estimates.</p>
        <div className="assignment-columns">
          <section className="assignment-card"><h2>Current</h2>{currentLoads.map((load) => <p key={load.nurseId}><strong>{nameOf(load.nurseId)}</strong><span>{load.admissions} beds · {load.minutes} min</span></p>)}</section>
          <section className="assignment-card"><h2>Draft recommendation</h2>{draftLoads.map((load) => <p key={load.nurseId}><strong>{nameOf(load.nurseId)}</strong><span>{load.admissions} beds · {load.minutes} min</span></p>)}</section>
        </div>
        <div className="assignment-card"><h2>Why this split?</h2><ul>{recommendation.explanations.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>
        <div className="assignment-card"><h2>Review each bed</h2><div className="assignment-rows">
          {context.admissions.map((item) => {
            const estimate = recommendation.admission_loads.find((load) => load.admission_id === item.id)
            return <div className="assignment-row" key={item.id}>
              <strong>{item.bedLabel}</strong><span>{estimate?.task_count ?? 0} tasks · {estimate?.estimated_minutes ?? 0} min</span>
              <span>Current: {nameOf(item.currentOwnerId)}</span>
              <label>Draft owner <select aria-label={`Draft owner for ${item.bedLabel}`} value={draft.find((entry) => entry.admission_id === item.id)?.nurse_id ?? ''}
                onChange={(event) => setDraft((items) => editPlan(items, item.id, event.target.value))}>
                {context.nurses.map((nurse) => <option key={nurse.id} value={nurse.id}>{nurse.name}</option>)}
              </select></label>
            </div>
          })}
        </div></div>
        <div className="assignment-footer"><p>Changes take effect only after confirmation.</p><button type="button" disabled={busy} onClick={() => void confirm()}>Confirm shift assignments</button></div>
      </>}
    </>}
  </section>
}
