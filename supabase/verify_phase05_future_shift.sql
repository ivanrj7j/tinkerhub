-- Rollback-only Phase 05 regression check. Run in Supabase SQL Editor after the fix migration.
-- It creates a fictional occurrence after every existing shift, completes it as an
-- existing Nurse, checks the next occurrence, then rolls all test data back.

begin;
do $$
declare
  v_ward uuid := '00000000-0000-4000-8000-000000000002';
  v_template uuid := '00000000-0000-4000-8000-000000000004';
  v_nurse uuid;
  v_admission uuid;
  v_shift uuid;
  v_task uuid;
  v_next uuid;
  v_anchor timestamptz;
  v_result jsonb;
  v_repeat jsonb;
  v_next_shift uuid;
  v_next_owner uuid;
  v_next_due timestamptz;
  v_count integer;
begin
  select s.id into v_nurse from public.staff_profiles s
  join public.ward_access wa on wa.staff_id = s.id and wa.ward_id = v_ward
  where s.role = 'NURSE' and s.is_active order by s.created_at limit 1;
  select a.id into v_admission from public.admissions a
  where a.ward_id = v_ward and a.visit_label = 'DEMO-ADM-03' and a.status = 'ACTIVE' limit 1;
  if v_nurse is null or v_admission is null or not exists (
    select 1 from public.task_templates where id = v_template and ward_id = v_ward
  ) then
    raise exception 'Phase 04/05 fictional admission, template, and Nurse setup is required';
  end if;

  select greatest(coalesce(max(ends_at), now()), now()) + interval '1 day'
    into v_anchor from public.shifts where ward_id = v_ward;
  insert into public.shifts (ward_id, starts_at, ends_at, status)
  values (v_ward, v_anchor - interval '1 hour', v_anchor + interval '1 minute', 'ACTIVE')
  returning id into v_shift;
  insert into public.shift_staff (shift_id, ward_id, staff_id)
  values (v_shift, v_ward, v_nurse);
  insert into public.tasks (ward_id, admission_id, shift_id, template_id, title, category,
    priority, estimated_minutes, scheduled_for, due_at, current_owner_id, created_source)
  values (v_ward, v_admission, v_shift, v_template, 'Regression check: Vitals recheck',
    'VITALS', 'ROUTINE', 5, v_anchor, v_anchor, v_nurse, 'SEED')
  returning id into v_task;

  perform set_config('request.jwt.claim.sub', v_nurse::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_nurse)::text, true);
  v_result := public.act_on_task(v_task, 'DONE');
  v_next := (v_result->>'next_task_id')::uuid;
  if v_next is null then
    raise exception 'Completion did not create the next recurring occurrence';
  end if;
  select shift_id, current_owner_id, due_at into v_next_shift, v_next_owner, v_next_due
    from public.tasks where id = v_next;
  if v_next_shift is not null or v_next_owner is not null then
    raise exception 'Future occurrence inherited an old shift or Nurse';
  end if;
  if v_next_due <= v_anchor + interval '1 minute' then
    raise exception 'Next due time did not advance beyond the original shift';
  end if;
  if not exists (
    select 1 from public.task_events
    where task_id = v_next and event_type = 'CREATED'
  ) then
    raise exception 'New occurrence is missing its creation event';
  end if;
  v_repeat := public.act_on_task(v_task, 'DONE');
  if coalesce((v_repeat->>'already_applied')::boolean, false) is not true then
    raise exception 'Repeated completion was not idempotent';
  end if;
  select count(*) into v_count from public.tasks
    where admission_id = v_admission and template_id = v_template and scheduled_for = v_next_due;
  if v_count <> 1 then
    raise exception 'Repeated completion created a duplicate occurrence';
  end if;
  if exists (
    select 1 from public.tasks t
    join public.shifts s on s.id = t.shift_id
    where t.ward_id = v_ward and t.created_source = 'TEMPLATE'
      and t.status = 'PENDING' and t.due_at > now()
      and (t.due_at < s.starts_at or t.due_at >= s.ends_at or s.status = 'CLOSED')
  ) then
    raise exception 'A future pending template task is still linked to a shift outside its due time';
  end if;
  raise notice 'Future occurrence has no old shift or owner, has an event, and is unique. Rolling back test data.';
end $$;
rollback;
