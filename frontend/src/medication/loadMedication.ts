import { supabase } from '../lib/supabase'

export type MedicationItem = { id: string; label: string; displayDose: string }
export type MedicationEvent = { id: string; type: string; at: string; actor: string; detail: string | null }
export type MedicationRequest = {
  id: string; admissionId: string; catalogId: string; bedLabel: string; itemLabel: string; displayDose: string
  requesterName: string; requestedAt: string; status: string; doctorReply: string | null
  respondedAt: string | null; responderName: string | null; nurseOutcome: string | null
  outcomeAt: string | null; outcomeName: string | null; events: MedicationEvent[]
}
export type MedicationSnapshot = { items: MedicationItem[]; requests: MedicationRequest[] }

export async function loadMedication(wardId: string, hospitalId: string): Promise<MedicationSnapshot> {
  if (!supabase) throw new Error('Supabase is not configured')
  const [catalog, requests, placements, beds, staff] = await Promise.all([
    supabase.from('medication_catalog').select('id,label,display_dose').eq('hospital_id', hospitalId).eq('is_active', true),
    supabase.from('medication_requests').select('id,admission_id,catalog_id,requested_by,requested_at,status,doctor_reply,responded_by,responded_at,nurse_outcome,outcome_by,outcome_at').eq('ward_id', wardId).order('requested_at', { ascending: false }),
    supabase.from('bed_assignments').select('admission_id,bed_id').eq('ward_id', wardId).is('assigned_until', null),
    supabase.from('beds').select('id,label').eq('ward_id', wardId),
    supabase.from('staff_profiles').select('id,full_name').eq('hospital_id', hospitalId),
  ])
  for (const result of [catalog, requests, placements, beds, staff]) if (result.error) throw result.error
  const requestIds = (requests.data ?? []).map((row) => row.id)
  const events = requestIds.length ? await supabase.from('medication_events').select('id,request_id,event_type,event_data,actor_id,occurred_at')
    .in('request_id', requestIds).order('occurred_at') : { data: [], error: null }
  if (events.error) throw events.error
  const names = new Map((staff.data ?? []).map((row) => [row.id, row.full_name]))
  const labels = new Map((beds.data ?? []).map((row) => [row.id, row.label]))
  const admissionBeds = new Map((placements.data ?? []).map((row) => [row.admission_id, labels.get(row.bed_id) ?? 'Bed']))
  const items = (catalog.data ?? []).map((row) => ({ id: row.id, label: row.label, displayDose: row.display_dose }))
  const itemById = new Map(items.map((item) => [item.id, item]))
  return {
    items,
    requests: (requests.data ?? []).map((row) => ({
      id: row.id, admissionId: row.admission_id, catalogId: row.catalog_id, bedLabel: admissionBeds.get(row.admission_id) ?? 'Previous bed',
      itemLabel: itemById.get(row.catalog_id)?.label ?? 'Catalog item', displayDose: itemById.get(row.catalog_id)?.displayDose ?? '',
      requesterName: names.get(row.requested_by) ?? 'Ward Nurse', requestedAt: row.requested_at,
      status: row.status, doctorReply: row.doctor_reply, respondedAt: row.responded_at,
      responderName: row.responded_by ? names.get(row.responded_by) ?? 'Doctor' : null,
      nurseOutcome: row.nurse_outcome, outcomeAt: row.outcome_at,
      outcomeName: row.outcome_by ? names.get(row.outcome_by) ?? 'Nurse' : null,
      events: (events.data ?? []).filter((event) => event.request_id === row.id).map((event) => ({
        id: event.id, type: event.event_type, at: event.occurred_at,
        actor: event.actor_id ? names.get(event.actor_id) ?? 'Ward staff' : 'System',
        detail: event.event_data?.reply ?? event.event_data?.outcome ?? null,
      })),
    })),
  }
}
