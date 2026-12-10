-- Phase 05 correction: future recurring work must not inherit an expired shift.
-- An occurrence with no covering shift remains visible on the ward, but unassigned
-- until a future shift is explicitly configured and its owner confirmed.
begin;

alter table public.tasks alter column shift_id drop not null;
alter table public.tasks add constraint tasks_owner_requires_shift
  check (shift_id is not null or current_owner_id is null);

create or replace function public.act_on_task(p_task_id uuid, p_action text, p_reason text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_task public.tasks%rowtype;
  v_template_title text;
  v_template_category text;
  v_template_priority text;
  v_template_effort integer;
  v_interval integer;
  v_times time[];
  v_paused boolean;
  v_timezone text;
  v_next_due timestamptz;
  v_next_shift uuid;
  v_next_shift_status text;
  v_next_owner uuid;
  v_next_task uuid;
  v_reason text;
begin
  if p_action is null or p_action not in ('DONE', 'DELAYED') or v_actor is null then
    raise exception 'Task action is not permitted' using errcode = '42501';
  end if;
  select * into v_task from public.tasks where id = p_task_id for update;
  if not found or v_task.current_owner_id is distinct from v_actor or not exists (
    select 1 from public.staff_profiles s
    join public.ward_access wa on wa.staff_id = s.id and wa.ward_id = v_task.ward_id
    where s.id = v_actor and s.role = 'NURSE' and s.is_active
  ) then
    raise exception 'Task action is not permitted' using errcode = '42501';
  end if;
  if v_task.status = p_action then
    return jsonb_build_object('status', v_task.status, 'already_applied', true);
  end if;
  if v_task.status not in ('PENDING', 'DELAYED') then
    raise exception 'This task can no longer be changed';
  end if;

  if p_action = 'DELAYED' then
    v_reason := coalesce(nullif(btrim(p_reason), ''), 'Busy with emergency');
    if v_reason not in ('Busy with emergency', 'Waiting for supplies', 'Patient unavailable') then
      raise exception 'Choose a preset delay reason';
    end if;
    update public.tasks set status = 'DELAYED', delayed_at = now(), delay_reason = v_reason
      where id = p_task_id;
    insert into public.task_events (task_id, actor_id, event_type, before_state, after_state)
      values (p_task_id, v_actor, 'DELAYED', jsonb_build_object('status', v_task.status),
        jsonb_build_object('status', 'DELAYED', 'reason', v_reason));
    return jsonb_build_object('status', 'DELAYED', 'already_applied', false);
  end if;

  update public.tasks set status = 'DONE', completed_at = now() where id = p_task_id;
  insert into public.task_events (task_id, actor_id, event_type, before_state, after_state)
    values (p_task_id, v_actor, 'DONE', jsonb_build_object('status', v_task.status), jsonb_build_object('status', 'DONE'));

  if v_task.template_id is not null then
    select t.title, t.category, t.priority, t.estimated_minutes,
      case when o.interval_minutes is not null then o.interval_minutes
        when o.schedule_times is not null then null else t.interval_minutes end,
      case when o.schedule_times is not null then o.schedule_times
        when o.interval_minutes is not null then null else t.schedule_times end,
      coalesce(o.is_paused, false), h.timezone
      into v_template_title, v_template_category, v_template_priority, v_template_effort,
        v_interval, v_times, v_paused, v_timezone
    from public.task_templates t
    join public.wards w on w.id = t.ward_id
    join public.hospitals h on h.id = w.hospital_id
    join public.admissions a on a.id = v_task.admission_id and a.status = 'ACTIVE'
    left join public.admission_task_overrides o on o.admission_id = a.id and o.template_id = t.id
    where t.id = v_task.template_id and t.is_active;

    if found and not v_paused then
      v_next_due := public.next_task_due(greatest(v_task.scheduled_for, now()), v_interval, v_times, v_timezone);
      if v_next_due is not null then
        select s.id, s.status into v_next_shift, v_next_shift_status
        from public.shifts s
        where s.ward_id = v_task.ward_id
          and s.status in ('ACTIVE', 'PLANNED')
          and s.starts_at <= v_next_due and s.ends_at > v_next_due
        order by case when s.status = 'ACTIVE' then 0 else 1 end, s.starts_at desc
        limit 1;
        v_next_owner := null;
        if v_next_shift_status = 'ACTIVE' and exists (
          select 1 from public.shift_staff
          where shift_id = v_next_shift and staff_id = v_actor
        ) then
          v_next_owner := v_actor;
        end if;
        insert into public.tasks (ward_id, admission_id, shift_id, template_id, title, category, priority,
          estimated_minutes, scheduled_for, due_at, current_owner_id, created_source)
        values (v_task.ward_id, v_task.admission_id, v_next_shift, v_task.template_id,
          v_template_title, v_template_category, v_template_priority, v_template_effort,
          v_next_due, v_next_due, v_next_owner, 'TEMPLATE')
        on conflict do nothing returning id into v_next_task;
        if v_next_task is not null then
          insert into public.task_events (task_id, actor_id, event_type, after_state)
            values (v_next_task, null, 'CREATED',
              jsonb_build_object('status', 'PENDING', 'source', 'TEMPLATE',
                'shift_id', v_next_shift, 'owner_id', v_next_owner));
        end if;
      end if;
    end if;
  end if;
  return jsonb_build_object('status', 'DONE', 'already_applied', false, 'next_task_id', v_next_task);
end $$;

revoke all on function public.act_on_task(uuid, text, text) from public, anon;
grant execute on function public.act_on_task(uuid, text, text) to authenticated;

-- Repair only future, pending template occurrences already linked to a shift
-- that does not cover their due time. Never rewrite completed task history.
do $$
declare
  v_row record;
begin
  for v_row in
    select t.id, t.shift_id as old_shift_id, t.current_owner_id as old_owner_id,
      (select s.id from public.shifts s
       where s.ward_id = t.ward_id and s.status in ('ACTIVE', 'PLANNED')
         and s.starts_at <= t.due_at and s.ends_at > t.due_at
       order by case when s.status = 'ACTIVE' then 0 else 1 end, s.starts_at desc
       limit 1) as covering_shift_id
    from public.tasks t
    join public.shifts old_shift on old_shift.id = t.shift_id
    where t.created_source = 'TEMPLATE' and t.status = 'PENDING'
      and t.due_at > now()
      and (t.due_at < old_shift.starts_at or t.due_at >= old_shift.ends_at
        or old_shift.status = 'CLOSED')
  loop
    update public.tasks set shift_id = v_row.covering_shift_id, current_owner_id = null
      where id = v_row.id;
    insert into public.task_events (task_id, actor_id, event_type, before_state, after_state)
    values (v_row.id, null, 'SHIFT_RECONCILED',
      jsonb_build_object('shift_id', v_row.old_shift_id, 'owner_id', v_row.old_owner_id),
      jsonb_build_object('shift_id', v_row.covering_shift_id, 'owner_id', null));
  end loop;
end $$;

commit;
