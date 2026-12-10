-- Fictional Phase 05 tasks for one EXISTING invited Nurse account.
-- In Supabase SQL Editor, set account_email below to your invited address.
-- Keep your filled-in copy out of Git. This script sends no email and changes no role.
-- Requires the Phase 02-05 schema/seeds and an active Nurse profile with demo-ward access.
-- Repeatable: existing seeded tasks and their statuses/due times are never reset.

do $$
declare
  account_email text := '';
  demo_hospital uuid := '00000000-0000-4000-8000-000000000001';
  demo_ward uuid := '00000000-0000-4000-8000-000000000002';
  vitals_template uuid := '00000000-0000-4000-8000-000000000004';
  nurse_id uuid;
  current_shift uuid;
  admission_id uuid;
  v_task_id uuid;
  new_tasks integer := 0;
  inserted_rows integer;
  task_spec record;
begin
  if btrim(account_email) = '' then
    raise exception 'Fill in account_email with your existing invited Nurse email before running this script';
  end if;
  if not exists (
    select 1 from public.hospitals h join public.wards w on w.hospital_id = h.id
    where h.id = demo_hospital and h.name = 'Demo Teaching Hospital'
      and w.id = demo_ward and w.name = 'General Medicine Demo Ward'
  ) then
    raise exception 'The fictional Phase 02 hospital and ward must be seeded first';
  end if;

  select u.id into nurse_id from auth.users u
  where lower(u.email) = lower(btrim(account_email)) limit 1;
  if nurse_id is null then
    raise exception 'No invited Auth user matches account_email';
  end if;
  if not exists (
    select 1 from public.staff_profiles s
    join public.ward_access wa on wa.staff_id = s.id and wa.ward_id = demo_ward
    where s.id = nurse_id and s.hospital_id = demo_hospital
      and s.role = 'NURSE' and s.is_active
  ) then
    raise exception 'This Auth user needs an active Nurse profile and access to the demo ward';
  end if;
  if not exists (select 1 from public.task_templates where id = vitals_template and ward_id = demo_ward) then
    raise exception 'Run the Phase 05 migration and seed before this script';
  end if;

  select s.id into current_shift from public.shifts s
  where s.ward_id = demo_ward and s.status = 'ACTIVE'
    and s.starts_at <= now() and s.ends_at > now()
  order by s.starts_at desc limit 1;
  if current_shift is null then
    insert into public.shifts (ward_id, starts_at, ends_at, status)
    values (demo_ward, now() - interval '1 hour', now() + interval '12 hours', 'ACTIVE')
    returning id into current_shift;
  end if;
  insert into public.shift_staff (shift_id, ward_id, staff_id)
  values (current_shift, demo_ward, nurse_id)
  on conflict (shift_id, staff_id) do nothing;

  for task_spec in
    select * from (values
      (1, 'B01', 'Account demo: Vitals check', 'VITALS', 'HIGH', 10, -15, false),
      (2, 'B02', 'Account demo: IV check', 'IV', 'ROUTINE', 10, 10, false),
      (3, 'B03', 'Account demo: Vitals recheck', 'VITALS', 'ROUTINE', 5, 25, true),
      (4, 'B04', 'Account demo: Medication round', 'MEDICATION', 'ROUTINE', 10, 70, false),
      (5, 'B05', 'Account demo: Paused vitals check', 'VITALS', 'ROUTINE', 5, 90, true)
    ) as spec(item_no, bed_label, title, category, priority, effort_minutes, due_offset_minutes, recurring)
  loop
    select a.id into admission_id
    from public.beds b
    join public.bed_assignments ba on ba.bed_id = b.id and ba.assigned_until is null
    join public.admissions a on a.id = ba.admission_id and a.status = 'ACTIVE'
    where b.ward_id = demo_ward and b.label = task_spec.bed_label;
    if admission_id is null then
      raise exception 'No active fictional admission in bed %; run the Phase 04 seed first', task_spec.bed_label;
    end if;

    v_task_id := md5(nurse_id::text || ':phase05-account-task:' || task_spec.item_no::text)::uuid;
    insert into public.tasks (id, ward_id, admission_id, shift_id, template_id, title, category,
      priority, estimated_minutes, scheduled_for, due_at, current_owner_id, created_source)
    values (v_task_id, demo_ward, admission_id, current_shift,
      case when task_spec.recurring then vitals_template else null end,
      task_spec.title, task_spec.category, task_spec.priority, task_spec.effort_minutes,
      now() + task_spec.due_offset_minutes * interval '1 minute',
      now() + task_spec.due_offset_minutes * interval '1 minute', nurse_id, 'SEED')
    on conflict (id) do nothing;
    get diagnostics inserted_rows = row_count;
    new_tasks := new_tasks + inserted_rows;

    insert into public.task_events (task_id, actor_id, event_type, after_state)
    select v_task_id, null, 'CREATED',
      jsonb_build_object('status', 'PENDING', 'source', 'SEED', 'scenario', 'ACCOUNT_DEMO')
    where not exists (
      select 1 from public.task_events e where e.task_id = v_task_id and e.event_type = 'CREATED'
    );
  end loop;
  raise notice 'Added % new fictional tasks to the existing Nurse account; repeat runs leave earlier task state unchanged.', new_tasks;
end $$;
