-- Phase 05: trusted nurse task transition and recurrence.
-- Direct client writes stay denied by RLS; authenticated nurses use this RPC.

create function public.next_task_due(
  p_from timestamptz, p_interval_minutes integer, p_schedule_times time[], p_timezone text
) returns timestamptz
language plpgsql stable set search_path = '' as $$
declare
  v_next timestamptz;
begin
  if p_interval_minutes is not null then
    return p_from + make_interval(mins => p_interval_minutes);
  end if;
  select min((days.day_value::date + schedule.scheduled_time) at time zone p_timezone)
    into v_next
  from generate_series((p_from at time zone p_timezone)::date,
    (p_from at time zone p_timezone)::date + 1, interval '1 day') as days(day_value)
  cross join unnest(p_schedule_times) as schedule(scheduled_time)
  where (days.day_value::date + schedule.scheduled_time) at time zone p_timezone > p_from;
  return v_next;
end $$;

create function public.act_on_task(p_task_id uuid, p_action text, p_reason text default null)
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
      -- A late completion advances to the next future slot without backfilling missed rounds.
      v_next_due := public.next_task_due(greatest(v_task.scheduled_for, now()), v_interval, v_times, v_timezone);
      if v_next_due is not null then
        select id into v_next_shift from public.shifts
          where ward_id = v_task.ward_id and starts_at <= v_next_due and ends_at > v_next_due
          order by starts_at desc limit 1;
        v_next_shift := coalesce(v_next_shift, v_task.shift_id);
        v_next_owner := v_actor;
        if not exists (select 1 from public.shift_staff where shift_id = v_next_shift and staff_id = v_actor) then
          v_next_owner := null;
        end if;
        insert into public.tasks (ward_id, admission_id, shift_id, template_id, title, category, priority,
          estimated_minutes, scheduled_for, due_at, current_owner_id, created_source)
        values (v_task.ward_id, v_task.admission_id, v_next_shift, v_task.template_id,
          v_template_title, v_template_category, v_template_priority, v_template_effort,
          v_next_due, v_next_due, v_next_owner, 'TEMPLATE')
        on conflict do nothing returning id into v_next_task;
        if v_next_task is not null then
          insert into public.task_events (task_id, actor_id, event_type, after_state)
            values (v_next_task, null, 'CREATED', jsonb_build_object('status', 'PENDING', 'source', 'TEMPLATE'));
        end if;
      end if;
    end if;
  end if;
  return jsonb_build_object('status', 'DONE', 'already_applied', false, 'next_task_id', v_next_task);
end $$;

revoke all on function public.next_task_due(timestamptz, integer, time[], text) from public, anon;
revoke all on function public.act_on_task(uuid, text, text) from public, anon;
grant execute on function public.act_on_task(uuid, text, text) to authenticated;
