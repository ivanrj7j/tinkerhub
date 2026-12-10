-- Phase 02 fictional location seed. Repeatable and safe to rerun.
-- Staff, patient admissions, and task demo records are added in later phases.

insert into public.hospitals (id, name, timezone, status)
values ('00000000-0000-4000-8000-000000000001', 'Demo Teaching Hospital', 'Asia/Kolkata', 'ACTIVE')
on conflict (id) do nothing;

insert into public.wards (id, hospital_id, name, ward_type, status)
values (
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000001',
  'General Medicine Demo Ward',
  'GENERAL_MEDICINE',
  'ACTIVE'
)
on conflict (id) do nothing;

insert into public.beds (ward_id, label, status)
select
  '00000000-0000-4000-8000-000000000002'::uuid,
  'B' || lpad(bed_number::text, 2, '0'),
  'AVAILABLE'
from generate_series(1, 41) as bed_number
on conflict (ward_id, label) do nothing;

insert into public.demo_settings (ward_id, time_offset_minutes)
values ('00000000-0000-4000-8000-000000000002', 0)
on conflict (ward_id) do nothing;
