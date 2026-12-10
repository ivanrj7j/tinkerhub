-- Phase 04 fictional ward snapshot. Run after Phase 02/03 setup.
-- Idempotent: adds missing demo records and does not rewrite existing work.
-- Never run this in a real hospital project.
begin;

insert into public.shifts (id, ward_id, starts_at, ends_at, status)
values ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000002',
  now() - interval '1 hour', now() + interval '12 hours', 'ACTIVE')
on conflict (id) do nothing;

insert into public.patients (hospital_id, full_name, mrn)
select '00000000-0000-4000-8000-000000000001'::uuid,
  'Fictional Patient ' || lpad(n::text, 2, '0'), 'DEMO-P' || lpad(n::text, 2, '0')
from generate_series(1, 37) as n
on conflict (hospital_id, mrn) do nothing;

insert into public.admissions (hospital_id, patient_id, ward_id, visit_label, admitted_at, acuity, status)
select p.hospital_id, p.id, '00000000-0000-4000-8000-000000000002'::uuid,
  'DEMO-ADM-' || lpad(n::text, 2, '0'), now() - interval '1 day',
  case when n % 9 = 0 then 'HIGH' when n % 3 = 0 then 'MED' else 'LOW' end, 'ACTIVE'
from generate_series(1, 37) as n
join public.patients p on p.hospital_id = '00000000-0000-4000-8000-000000000001'::uuid
  and p.mrn = 'DEMO-P' || lpad(n::text, 2, '0')
where not exists (
  select 1 from public.admissions a
  where a.ward_id = '00000000-0000-4000-8000-000000000002'::uuid
    and a.visit_label = 'DEMO-ADM-' || lpad(n::text, 2, '0')
);

insert into public.bed_assignments (ward_id, admission_id, bed_id, assigned_from)
select a.ward_id, a.id, b.id, now() - interval '1 day'
from public.admissions a
join public.beds b on b.ward_id = a.ward_id and b.label = 'B' || right(a.visit_label, 2)
where a.ward_id = '00000000-0000-4000-8000-000000000002'::uuid
  and a.visit_label like 'DEMO-ADM-__'
  and not exists (select 1 from public.bed_assignments ba where ba.admission_id = a.id and ba.assigned_until is null);

insert into public.shift_staff (shift_id, ward_id, staff_id)
select '00000000-0000-4000-8000-000000000003'::uuid,
  '00000000-0000-4000-8000-000000000002'::uuid, nurse.id
from (
  select s.id from public.staff_profiles s
  join public.ward_access wa on wa.staff_id = s.id and wa.ward_id = '00000000-0000-4000-8000-000000000002'::uuid
  where s.hospital_id = '00000000-0000-4000-8000-000000000001'::uuid and s.role = 'NURSE' and s.is_active
  order by s.created_at, s.id limit 1
) nurse
on conflict (shift_id, staff_id) do nothing;

insert into public.shift_bed_assignments (ward_id, shift_id, admission_id, bed_id, nurse_id)
select a.ward_id, ss.shift_id, a.id, ba.bed_id, ss.staff_id
from public.admissions a
join public.bed_assignments ba on ba.admission_id = a.id and ba.assigned_until is null
join lateral (
  select ss.shift_id, ss.staff_id from public.shift_staff ss
  join public.staff_profiles s on s.id = ss.staff_id and s.role = 'NURSE'
  where ss.ward_id = a.ward_id and ss.shift_id = '00000000-0000-4000-8000-000000000003'::uuid
  order by ss.joined_at, ss.staff_id limit 1
) ss on true
where a.ward_id = '00000000-0000-4000-8000-000000000002'::uuid
  and a.visit_label like 'DEMO-ADM-__'
  and not exists (select 1 from public.shift_bed_assignments sba where sba.shift_id = ss.shift_id and sba.admission_id = a.id and sba.ended_at is null);

insert into public.tasks (ward_id, admission_id, shift_id, title, category, priority, estimated_minutes,
  scheduled_for, due_at, current_owner_id, status, completed_at, delayed_at, delay_reason, created_source)
select a.ward_id, a.id, '00000000-0000-4000-8000-000000000003'::uuid,
  task.title, task.category, task.priority, task.estimated_minutes,
  task.due_at, task.due_at, nurse.staff_id, task.status,
  case when task.status = 'DONE' then now() - interval '5 minutes' end,
  case when task.status = 'DELAYED' then now() - interval '5 minutes' end,
  case when task.status = 'DELAYED' then 'Busy with emergency' end, 'SEED'
from public.admissions a
join public.bed_assignments ba on ba.admission_id = a.id and ba.assigned_until is null
join public.beds b on b.id = ba.bed_id
cross join lateral (select right(b.label, 2)::integer as n) number
cross join lateral (
  select
    case when number.n % 5 = 0 then 'IV check' when number.n % 3 = 0 then 'Vitals' else 'Medication round' end as title,
    case when number.n % 5 = 0 then 'IV' when number.n % 3 = 0 then 'VITALS' else 'MEDICATION' end as category,
    case when number.n % 9 = 0 then 'CRITICAL' when number.n % 5 = 0 then 'HIGH' else 'ROUTINE' end as priority,
    5 + (number.n % 3) * 5 as estimated_minutes,
    now() + (case when number.n = 1 then -20 when number.n = 2 then -8
      when number.n <= 9 then 12 when number.n <= 16 then 25
      else 60 + (number.n % 5) * 25 end) * interval '1 minute' as due_at,
    case when number.n = 19 then 'DELAYED' when number.n % 11 = 0 then 'DONE' else 'PENDING' end as status
) task
left join lateral (
  select ss.staff_id from public.shift_staff ss
  join public.staff_profiles s on s.id = ss.staff_id and s.role = 'NURSE'
  where ss.shift_id = '00000000-0000-4000-8000-000000000003'::uuid
  order by ss.joined_at, ss.staff_id limit 1
) nurse on true
where a.ward_id = '00000000-0000-4000-8000-000000000002'::uuid
  and a.visit_label like 'DEMO-ADM-__'
  and not exists (select 1 from public.tasks t where t.admission_id = a.id and t.created_source = 'SEED');

insert into public.task_events (task_id, actor_id, event_type, after_state)
select t.id, null, 'CREATED', jsonb_build_object('status', t.status, 'source', 'SEED')
from public.tasks t
join public.admissions a on a.id = t.admission_id
where a.ward_id = '00000000-0000-4000-8000-000000000002'::uuid
  and a.visit_label like 'DEMO-ADM-__' and t.created_source = 'SEED'
  and not exists (select 1 from public.task_events e where e.task_id = t.id and e.event_type = 'CREATED');

commit;
