-- Phase 06 optional, repeatable fictional history. No invitation is sent.
-- Creates two closed shifts and four discharged fictional admissions so these
-- historical tasks do not appear on the active bed board.
begin;

insert into public.shifts (id, ward_id, starts_at, ends_at, status)
values
  ('00000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000002', now() - interval '8 days', now() - interval '7 days 12 hours', 'CLOSED'),
  ('00000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000002', now() - interval '7 days', now() - interval '6 days 12 hours', 'CLOSED')
on conflict (id) do nothing;

insert into public.patients (hospital_id, full_name, mrn)
select '00000000-0000-4000-8000-000000000001'::uuid,
  'Fictional History Patient ' || n, 'DEMO-HISTORY-' || n
from generate_series(1, 4) n
on conflict (hospital_id, mrn) do nothing;

insert into public.admissions (hospital_id, patient_id, ward_id, visit_label, admitted_at, discharged_at, acuity, status)
select p.hospital_id, p.id, '00000000-0000-4000-8000-000000000002'::uuid,
  'DEMO-HISTORY-' || n, now() - interval '9 days', now() - interval '5 days', 'LOW', 'DISCHARGED'
from generate_series(1, 4) n
join public.patients p on p.hospital_id = '00000000-0000-4000-8000-000000000001'::uuid
  and p.mrn = 'DEMO-HISTORY-' || n
where not exists (select 1 from public.admissions a where a.ward_id = '00000000-0000-4000-8000-000000000002'::uuid
  and a.visit_label = 'DEMO-HISTORY-' || n);

insert into public.shift_staff (shift_id, ward_id, staff_id)
select s.id, s.ward_id, staff.id from public.shifts s
join public.staff_profiles staff on staff.role = 'NURSE' and staff.is_active
join public.ward_access wa on wa.staff_id = staff.id and wa.ward_id = s.ward_id
where s.id in ('00000000-0000-4000-8000-000000000006'::uuid, '00000000-0000-4000-8000-000000000007'::uuid)
on conflict (shift_id, staff_id) do nothing;

insert into public.tasks (ward_id, admission_id, shift_id, title, category, priority,
  estimated_minutes, scheduled_for, due_at, current_owner_id, status,
  completed_at, delayed_at, delay_reason, created_source)
select a.ward_id, a.id, s.id, work.title, work.category, 'ROUTINE', work.minutes,
  s.starts_at + interval '2 hours', s.starts_at + interval '2 hours', nurse.staff_id,
  case when work.category = 'IV' and right(a.visit_label, 1) in ('1', '3') then 'DELAYED' else 'DONE' end,
  case when work.category = 'IV' and right(a.visit_label, 1) in ('1', '3') then null else s.starts_at + interval '3 hours' end,
  case when work.category = 'IV' and right(a.visit_label, 1) in ('1', '3') then s.starts_at + interval '3 hours' else null end,
  case when work.category = 'IV' and right(a.visit_label, 1) in ('1', '3') then 'Waiting for supplies' else null end,
  'SEED'
from public.admissions a
join public.shifts s on s.ward_id = a.ward_id and s.id in
  ('00000000-0000-4000-8000-000000000006'::uuid, '00000000-0000-4000-8000-000000000007'::uuid)
cross join (values ('Vitals', 'VITALS', 8), ('IV check', 'IV', 15), ('Medication round', 'MEDICATION', 12))
  as work(title, category, minutes)
left join lateral (select ss.staff_id from public.shift_staff ss where ss.shift_id = s.id
  order by ss.staff_id limit 1) nurse on true
where a.visit_label like 'DEMO-HISTORY-%'
  and not exists (select 1 from public.tasks t where t.admission_id = a.id and t.shift_id = s.id and t.title = work.title);

insert into public.task_events (task_id, actor_id, event_type, after_state)
select t.id, null, t.status, jsonb_build_object('status', t.status, 'source', 'SEED')
from public.tasks t join public.admissions a on a.id = t.admission_id
where a.visit_label like 'DEMO-HISTORY-%'
  and not exists (select 1 from public.task_events e where e.task_id = t.id and e.event_type = t.status);

insert into public.cover_requests (task_id, requested_by, reason, status, responded_at)
select t.id, t.current_owner_id, 'Fictional past cover context', 'CANCELLED', t.due_at + interval '1 hour'
from public.tasks t join public.admissions a on a.id = t.admission_id
where a.visit_label like 'DEMO-HISTORY-%' and t.category = 'IV' and t.current_owner_id is not null
  and right(a.visit_label, 1) = '1'
  and not exists (select 1 from public.cover_requests c where c.task_id = t.id);

commit;
