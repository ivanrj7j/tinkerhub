-- Run after reset_fictional_project.sql and provisioning the ten Auth accounts.
-- Dedicated fictional project only. A clean dataset or Admin-only bootstrap is required.
begin;

do $$
begin
  if exists (select 1 from public.hospitals where id <> '00000000-0000-4000-8000-000000000001')
    or exists (select 1 from public.wards where id <> '00000000-0000-4000-8000-000000000002'
      or hospital_id <> '00000000-0000-4000-8000-000000000001')
    or exists (select 1 from public.beds)
    or exists (select 1 from public.patients)
    or exists (select 1 from public.shifts)
    or exists (select 1 from public.tasks)
    or exists (select 1 from public.medication_requests)
  then
    raise exception 'Fresh roster seed requires cleared work data and only the known fictional hospital/ward';
  end if;
  if (select count(*) from auth.users where email ~ '^test(admin1|doctor[12]|nurse[1-7])@test[.]com$') <> 10 then
    raise exception 'Create all ten specified Auth accounts before seeding';
  end if;
end $$;

insert into public.hospitals (id, name, timezone, status)
values ('00000000-0000-4000-8000-000000000001', 'Fictional Teaching Hospital', 'Asia/Kolkata', 'ACTIVE')
on conflict (id) do nothing;
insert into public.wards (id, hospital_id, name, ward_type, status)
values ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001',
  'General Medicine Ward', 'GENERAL_MEDICINE', 'ACTIVE')
on conflict (id) do nothing;
insert into public.beds (ward_id, label, status)
select '00000000-0000-4000-8000-000000000002', 'B' || lpad(n::text, 2, '0'), 'AVAILABLE'
from generate_series(1, 41) n;

insert into public.staff_profiles (id, hospital_id, full_name, role, is_active)
select u.id, '00000000-0000-4000-8000-000000000001', roster.full_name, roster.role, true
from (values
  ('testadmin1@test.com', 'Ward Admin One', 'ADMIN'),
  ('testdoctor1@test.com', 'Doctor One', 'DOCTOR'),
  ('testdoctor2@test.com', 'Doctor Two', 'DOCTOR'),
  ('testnurse1@test.com', 'Nurse One', 'NURSE'),
  ('testnurse2@test.com', 'Nurse Two', 'NURSE'),
  ('testnurse3@test.com', 'Nurse Three', 'NURSE'),
  ('testnurse4@test.com', 'Nurse Four', 'NURSE'),
  ('testnurse5@test.com', 'Nurse Five', 'NURSE'),
  ('testnurse6@test.com', 'Nurse Six', 'NURSE'),
  ('testnurse7@test.com', 'Nurse Seven', 'NURSE')
) roster(email, full_name, role)
join auth.users u on u.email = roster.email
on conflict (id) do update set full_name = excluded.full_name, role = excluded.role, is_active = true;

insert into public.ward_access (staff_id, ward_id, hospital_id)
select id, '00000000-0000-4000-8000-000000000002', hospital_id from public.staff_profiles
on conflict (staff_id, ward_id) do nothing;

insert into public.shifts (id, ward_id, starts_at, ends_at, status)
values ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000002',
  now() - interval '1 hour', now() + interval '11 hours', 'ACTIVE');

insert into public.shift_staff (shift_id, ward_id, staff_id)
select '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000002', id
from public.staff_profiles where role = 'NURSE';

insert into public.patients (hospital_id, full_name, mrn)
select '00000000-0000-4000-8000-000000000001',
  'Fictional Patient ' || lpad(n::text, 2, '0'), 'TEST-P' || lpad(n::text, 2, '0')
from generate_series(1, 21) n;

insert into public.admissions (hospital_id, patient_id, ward_id, visit_label, admitted_at,
  admission_reason, acuity, status)
select p.hospital_id, p.id, '00000000-0000-4000-8000-000000000002',
  'TEST-ADM-' || right(p.mrn, 2), now() - interval '6 hours',
  'Fictional ward coordination exercise',
  case when right(p.mrn, 2)::integer % 7 = 0 then 'HIGH'
    when right(p.mrn, 2)::integer % 3 = 0 then 'MED' else 'LOW' end,
  'ACTIVE'
from public.patients p;

insert into public.bed_assignments (ward_id, admission_id, bed_id, assigned_from)
select a.ward_id, a.id, b.id, now() - interval '6 hours'
from public.admissions a
join public.beds b on b.ward_id = a.ward_id and right(b.label, 2) = right(a.visit_label, 2);

insert into public.shift_bed_assignments (ward_id, shift_id, admission_id, bed_id, nurse_id, confirmed_by)
select a.ward_id, '00000000-0000-4000-8000-000000000003', a.id, b.id, nurse.id, admin.id
from public.admissions a
join public.beds b on b.ward_id = a.ward_id and right(b.label, 2) = right(a.visit_label, 2)
join auth.users nu on nu.email = 'testnurse' || (((right(b.label, 2)::integer - 1) / 3) + 1)::text || '@test.com'
join public.staff_profiles nurse on nurse.id = nu.id
cross join (select id from public.staff_profiles where role = 'ADMIN') admin;

insert into public.task_templates (ward_id, title, category, interval_minutes, priority, estimated_minutes)
values
  ('00000000-0000-4000-8000-000000000002', 'Vitals check', 'VITALS', 240, 'ROUTINE', 8),
  ('00000000-0000-4000-8000-000000000002', 'Ward round check', 'ROUNDS', 240, 'ROUTINE', 12);

insert into public.tasks (ward_id, admission_id, shift_id, template_id, title, category, priority,
  estimated_minutes, scheduled_for, due_at, current_owner_id, status, created_source)
select a.ward_id, a.id, sba.shift_id, template.id,
  template.title, template.category,
  case when right(b.label, 2)::integer % 7 = 0 then 'HIGH' else 'ROUTINE' end,
  template.estimated_minutes,
  now() + (task_number.n * 50 + right(b.label, 2)::integer * 3) * interval '1 minute',
  now() + (task_number.n * 50 + right(b.label, 2)::integer * 3) * interval '1 minute',
  sba.nurse_id, 'PENDING', 'SEED'
from public.shift_bed_assignments sba
join public.admissions a on a.id = sba.admission_id
join public.beds b on b.id = sba.bed_id
cross join generate_series(1, 2) task_number(n)
join public.task_templates template on template.ward_id = a.ward_id
  and template.title = case when task_number.n = 1 then 'Vitals check' else 'Ward round check' end;

insert into public.task_events (task_id, actor_id, event_type, after_state)
select id, null, 'CREATED', jsonb_build_object('status', 'PENDING', 'source', 'SEED')
from public.tasks;

-- Fictional catalog and requests supply the Phase 8 Doctor communication queue.
-- These records do not imply a prescription or medication safety decision.
insert into public.medication_catalog (hospital_id, label, display_dose)
values
  ('00000000-0000-4000-8000-000000000001', 'Training item A', 'fictional example'),
  ('00000000-0000-4000-8000-000000000001', 'Training item B', 'fictional example');

insert into public.medication_requests (hospital_id, ward_id, admission_id, catalog_id,
  requested_by, status)
select '00000000-0000-4000-8000-000000000001', a.ward_id, a.id, catalog.id,
  sba.nurse_id, 'PENDING'
from public.shift_bed_assignments sba
join public.admissions a on a.id = sba.admission_id
join public.beds b on b.id = sba.bed_id
join public.medication_catalog catalog on catalog.label = case when right(b.label, 2)::integer % 2 = 0
  then 'Training item A' else 'Training item B' end
where right(b.label, 2)::integer between 1 and 4;

insert into public.medication_events (request_id, actor_id, event_type, event_data)
select id, requested_by, 'REQUESTED', jsonb_build_object('source', 'FICTIONAL_SEED')
from public.medication_requests;

commit;
