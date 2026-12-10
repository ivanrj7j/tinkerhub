-- Rebuild only the known fictional ten-account ward. Auth identities are retained.
begin;
create function public.reset_fictional_ward(p_ward_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_hospital uuid := '00000000-0000-4000-8000-000000000001';
  v_ward uuid := '00000000-0000-4000-8000-000000000002';
  v_shift uuid := '00000000-0000-4000-8000-000000000003';
begin
  if auth.uid() is null or p_ward_id is distinct from v_ward or not exists (
    select 1 from public.staff_profiles where id = auth.uid() and hospital_id = v_hospital
      and role = 'ADMIN' and is_active
  ) then raise exception 'Only the fictional ward Admin can reset this scenario' using errcode = '42501'; end if;
  perform 1 from public.wards where id = v_ward and hospital_id = v_hospital for update;
  if not found or (select count(*) from public.hospitals) <> 1
    or (select count(*) from public.wards) <> 1
    or (select count(*) from public.staff_profiles) <> 10
    or (select count(*) from auth.users) <> 10
    or (select count(*) from public.staff_profiles where hospital_id = v_hospital and is_active) <> 10
    or (select count(*) from auth.users where email ~ '^test(admin1|doctor[12]|nurse[1-7])@test[.]com$') <> 10
    or (select count(*) from public.staff_profiles where role = 'ADMIN') <> 1
    or (select count(*) from public.staff_profiles where role = 'DOCTOR') <> 2
    or (select count(*) from public.staff_profiles where role = 'NURSE') <> 7
    or (select count(*) from public.ward_access where ward_id = v_ward) <> 10
    or exists (
      select 1 from public.staff_profiles s join auth.users u on u.id = s.id
      where (u.email = 'testadmin1@test.com' and s.role <> 'ADMIN')
        or (u.email like 'testdoctor%@test.com' and s.role <> 'DOCTOR')
        or (u.email like 'testnurse%@test.com' and s.role <> 'NURSE')
    )
  then raise exception 'Reset requires the exact dedicated ten-account fictional project'; end if;

  truncate table public.admin_rule_events, public.medication_events, public.medication_requests, public.medication_catalog,
    public.cover_requests, public.task_events, public.tasks, public.admission_task_overrides,
    public.task_templates, public.shift_assignment_reviews, public.shift_bed_assignments,
    public.shift_staff, public.bed_assignments, public.admissions, public.patients,
    public.shifts, public.demo_settings, public.beds;

  insert into public.beds (ward_id, label, status)
  select v_ward, 'B' || lpad(n::text, 2, '0'), 'AVAILABLE' from generate_series(1, 41) n;
  insert into public.shifts (id, ward_id, starts_at, ends_at, status)
  values (v_shift, v_ward, now() - interval '1 hour', now() + interval '11 hours', 'ACTIVE');
  insert into public.shift_staff (shift_id, ward_id, staff_id)
  select v_shift, v_ward, id from public.staff_profiles where role = 'NURSE' and hospital_id = v_hospital;

  insert into public.patients (hospital_id, full_name, mrn)
  select v_hospital, 'Fictional Patient ' || lpad(n::text, 2, '0'), 'TEST-P' || lpad(n::text, 2, '0')
  from generate_series(1, 21) n;
  insert into public.admissions (hospital_id, patient_id, ward_id, visit_label, admitted_at,
    admission_reason, acuity, status)
  select v_hospital, p.id, v_ward, 'TEST-ADM-' || right(p.mrn, 2), now() - interval '6 hours',
    'Fictional ward coordination exercise',
    case when right(p.mrn, 2)::integer % 7 = 0 then 'HIGH'
      when right(p.mrn, 2)::integer % 3 = 0 then 'MED' else 'LOW' end, 'ACTIVE'
  from public.patients p where p.hospital_id = v_hospital;
  insert into public.bed_assignments (ward_id, admission_id, bed_id, assigned_from)
  select v_ward, a.id, b.id, now() - interval '6 hours'
  from public.admissions a join public.beds b on b.ward_id = v_ward
    and right(b.label, 2) = right(a.visit_label, 2);
  insert into public.shift_bed_assignments (ward_id, shift_id, admission_id, bed_id, nurse_id, confirmed_by)
  select v_ward, v_shift, a.id, b.id, nu.id, auth.uid()
  from public.admissions a join public.beds b on b.ward_id = v_ward
    and right(b.label, 2) = right(a.visit_label, 2)
  join auth.users u on u.email = 'testnurse' || (((right(b.label, 2)::integer - 1) / 3) + 1)::text || '@test.com'
  join public.staff_profiles nu on nu.id = u.id and nu.role = 'NURSE';

  insert into public.task_templates (ward_id, title, category, interval_minutes, priority, estimated_minutes)
  values (v_ward, 'Vitals check', 'VITALS', 240, 'ROUTINE', 8),
    (v_ward, 'Ward round check', 'ROUNDS', 240, 'ROUTINE', 12);
  insert into public.tasks (ward_id, admission_id, shift_id, template_id, title, category, priority,
    estimated_minutes, scheduled_for, due_at, current_owner_id, status, created_source)
  select v_ward, a.id, v_shift, t.id, t.title, t.category,
    case when right(b.label, 2)::integer % 7 = 0 then 'HIGH' else 'ROUTINE' end,
    t.estimated_minutes,
    now() + (task_number.n * 50 + right(b.label, 2)::integer * 3) * interval '1 minute',
    now() + (task_number.n * 50 + right(b.label, 2)::integer * 3) * interval '1 minute',
    sba.nurse_id, 'PENDING', 'SEED'
  from public.shift_bed_assignments sba
  join public.admissions a on a.id = sba.admission_id
  join public.beds b on b.id = sba.bed_id
  cross join generate_series(1, 2) task_number(n)
  join public.task_templates t on t.ward_id = v_ward
    and t.title = case when task_number.n = 1 then 'Vitals check' else 'Ward round check' end;
  insert into public.task_events (task_id, actor_id, event_type, after_state)
  select id, null, 'CREATED', jsonb_build_object('status', 'PENDING', 'source', 'SEED') from public.tasks;

  insert into public.medication_catalog (hospital_id, label, display_dose)
  values (v_hospital, 'Training item A', 'fictional example'),
    (v_hospital, 'Training item B', 'fictional example');
  insert into public.medication_requests (hospital_id, ward_id, admission_id, catalog_id,
    requested_by, status)
  select v_hospital, v_ward, a.id, c.id, sba.nurse_id, 'PENDING'
  from public.shift_bed_assignments sba
  join public.admissions a on a.id = sba.admission_id
  join public.beds b on b.id = sba.bed_id
  join public.medication_catalog c on c.label = case when right(b.label, 2)::integer % 2 = 0
    then 'Training item A' else 'Training item B' end
  where right(b.label, 2)::integer between 1 and 4;
  insert into public.medication_events (request_id, actor_id, event_type, event_data)
  select id, requested_by, 'REQUESTED', jsonb_build_object('source', 'FICTIONAL_SEED')
  from public.medication_requests;

  if (select count(*) from public.beds) <> 41
    or (select count(*) from public.admissions where status = 'ACTIVE') <> 21
    or (select count(*) from public.shift_bed_assignments where ended_at is null) <> 21
    or (select count(*) from public.tasks where status = 'PENDING') <> 42
    or (select count(*) from public.medication_requests where status = 'PENDING') <> 4
    or exists (select nurse_id from public.shift_bed_assignments group by nurse_id having count(*) <> 3)
    or exists (select current_owner_id from public.tasks group by current_owner_id having count(*) <> 6)
  then raise exception 'Reset did not produce the expected fictional work counts'; end if;

  return jsonb_build_object('beds', 41, 'admissions', 21, 'tasks', 42,
    'nurses', 7, 'doctor_requests', 4, 'demo_offset_minutes', 0);
end $$;
revoke all on function public.reset_fictional_ward(uuid) from public, anon, authenticated;
grant execute on function public.reset_fictional_ward(uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
