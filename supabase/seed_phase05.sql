-- Phase 05 repeatable fictional recurrence seed. Apply after Phase 04.
begin;

-- Keep a current fictional shift available for the next recurring occurrence.
insert into public.shifts (id, ward_id, starts_at, ends_at, status)
values ('00000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000002',
  now() - interval '1 hour', now() + interval '12 hours', 'ACTIVE')
on conflict (id) do nothing;

insert into public.shift_staff (shift_id, ward_id, staff_id)
select '00000000-0000-4000-8000-000000000005'::uuid,
  '00000000-0000-4000-8000-000000000002'::uuid, s.id
from public.staff_profiles s
join public.ward_access wa on wa.staff_id = s.id and wa.ward_id = '00000000-0000-4000-8000-000000000002'::uuid
where s.role = 'NURSE' and s.is_active
on conflict (shift_id, staff_id) do nothing;

insert into public.task_templates (id, ward_id, title, category, interval_minutes, priority, estimated_minutes)
values ('00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000002',
  'Vitals recheck', 'VITALS', 60, 'ROUTINE', 5)
on conflict (id) do nothing;

insert into public.admission_task_overrides (admission_id, template_id, ward_id, interval_minutes)
select a.id, '00000000-0000-4000-8000-000000000004'::uuid, a.ward_id, 30
from public.admissions a
where a.ward_id = '00000000-0000-4000-8000-000000000002'::uuid and a.visit_label = 'DEMO-ADM-03'
on conflict (admission_id, template_id) do nothing;

insert into public.admission_task_overrides (admission_id, template_id, ward_id, is_paused)
select a.id, '00000000-0000-4000-8000-000000000004'::uuid, a.ward_id, true
from public.admissions a
where a.ward_id = '00000000-0000-4000-8000-000000000002'::uuid and a.visit_label = 'DEMO-ADM-05'
on conflict (admission_id, template_id) do nothing;

insert into public.tasks (ward_id, admission_id, shift_id, template_id, title, category, priority,
  estimated_minutes, scheduled_for, due_at, current_owner_id, created_source)
select a.ward_id, a.id, seed_task.shift_id,
  '00000000-0000-4000-8000-000000000004'::uuid,
  'Vitals recheck', 'VITALS', 'ROUTINE', 5,
  seed_task.due_at + interval '5 minutes', seed_task.due_at + interval '5 minutes', seed_task.current_owner_id,
  'TEMPLATE'
from public.admissions a
join lateral (
  select t.shift_id, t.due_at, t.current_owner_id from public.tasks t
  where t.admission_id = a.id and t.created_source = 'SEED'
  order by t.created_at limit 1
) seed_task on true
where a.ward_id = '00000000-0000-4000-8000-000000000002'::uuid and a.visit_label = 'DEMO-ADM-03'
on conflict do nothing;

insert into public.task_events (task_id, actor_id, event_type, after_state)
select t.id, null, 'CREATED', jsonb_build_object('status', 'PENDING', 'source', 'TEMPLATE')
from public.tasks t
join public.admissions a on a.id = t.admission_id
where a.visit_label = 'DEMO-ADM-03' and t.template_id = '00000000-0000-4000-8000-000000000004'::uuid
  and not exists (select 1 from public.task_events e where e.task_id = t.id and e.event_type = 'CREATED');

commit;
