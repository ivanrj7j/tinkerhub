-- Phase 02 database verification. Run after the migration and seed.
-- All temporary patient/admission/placement rows are rolled back.
begin;

do $$
declare
  demo_hospital uuid := '00000000-0000-4000-8000-000000000001';
  demo_ward uuid := '00000000-0000-4000-8000-000000000002';
  sample_bed uuid;
  other_bed uuid;
  first_patient uuid;
  second_patient uuid;
  first_admission uuid;
  second_admission uuid;
  duplicate_rejected boolean := false;
begin
  if (select count(*) from public.hospitals where id = demo_hospital) <> 1
     or (select count(*) from public.wards where id = demo_ward and hospital_id = demo_hospital) <> 1 then
    raise exception 'Fictional hospital/ward seed is missing';
  end if;

  if (select count(*) from public.beds where ward_id = demo_ward) <> 41 then
    raise exception 'Expected 41 seeded beds';
  end if;

  if (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = any (array[
        'hospitals','wards','beds','staff_profiles','ward_access','patients','admissions',
        'bed_assignments','shifts','shift_staff','shift_bed_assignments','task_templates',
        'admission_task_overrides','tasks','task_events','cover_requests',
        'medication_catalog','medication_requests','medication_events','demo_settings'
      ]) and c.relrowsecurity) <> 20 then
    raise exception 'RLS is missing from one or more Phase 02 tables';
  end if;

  select id into strict sample_bed from public.beds where ward_id = demo_ward and label = 'B01';
  select id into strict other_bed from public.beds where ward_id = demo_ward and label = 'B02';

  insert into public.patients (hospital_id, full_name, mrn)
  values (demo_hospital, 'Fictional Verification One', 'VERIFY-ONE')
  returning id into first_patient;
  insert into public.patients (hospital_id, full_name, mrn)
  values (demo_hospital, 'Fictional Verification Two', 'VERIFY-TWO')
  returning id into second_patient;

  insert into public.admissions (hospital_id, patient_id, ward_id, admitted_at, discharged_at, status)
  values (demo_hospital, first_patient, demo_ward, now() - interval '2 days', now() - interval '1 day', 'DISCHARGED')
  returning id into first_admission;
  insert into public.admissions (hospital_id, patient_id, ward_id, admitted_at, status)
  values (demo_hospital, second_patient, demo_ward, now() - interval '1 hour', 'ACTIVE')
  returning id into second_admission;

  insert into public.bed_assignments (ward_id, admission_id, bed_id, assigned_from, assigned_until)
  values (demo_ward, first_admission, sample_bed, now() - interval '2 days', now() - interval '1 day');
  insert into public.bed_assignments (ward_id, admission_id, bed_id, assigned_from)
  values (demo_ward, second_admission, sample_bed, now() - interval '1 hour');

  begin
    insert into public.bed_assignments (ward_id, admission_id, bed_id, assigned_from)
    values (demo_ward, first_admission, sample_bed, now());
  exception when unique_violation then
    duplicate_rejected := true;
  end;
  if not duplicate_rejected then
    raise exception 'A second active placement in B01 was accepted';
  end if;

  duplicate_rejected := false;
  begin
    insert into public.bed_assignments (ward_id, admission_id, bed_id, assigned_from)
    values (demo_ward, second_admission, other_bed, now());
  exception when unique_violation then
    duplicate_rejected := true;
  end;
  if not duplicate_rejected then
    raise exception 'A second active bed for one admission was accepted';
  end if;

  raise notice 'Phase 02 checks passed: seed, RLS, bed reuse, active-bed and admission uniqueness';
end $$;

rollback;
