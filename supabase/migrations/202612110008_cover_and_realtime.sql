-- Phase 07: one-task cover requests and authorized live refresh signals.
-- Apply after 202612110007_staff_onboarding_followup.sql.
begin;

alter table public.cover_requests
  add column is_emergency boolean not null default false,
  add column expires_at timestamptz not null default (now() + interval '1 hour');
create index cover_requests_by_recipient on public.cover_requests(recipient_id, status, requested_at desc);

create function public.request_task_cover(
  p_task_id uuid, p_recipient_id uuid, p_emergency boolean default false, p_reason text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_task public.tasks%rowtype;
  v_existing public.cover_requests%rowtype;
  v_id uuid;
  v_reason text := nullif(btrim(p_reason), '');
begin
  select * into v_task from public.tasks where id = p_task_id for update;
  if not found or v_actor is null or v_task.current_owner_id is distinct from v_actor
    or v_task.status not in ('PENDING', 'DELAYED') or p_recipient_id is null or p_recipient_id = v_actor
    or not exists (
      select 1 from public.staff_profiles sp
      join public.ward_access wa on wa.staff_id = sp.id and wa.ward_id = v_task.ward_id
      join public.shift_staff ss on ss.staff_id = sp.id and ss.shift_id = v_task.shift_id
      join public.shifts sh on sh.id = ss.shift_id and sh.status = 'ACTIVE'
      where sp.id = v_actor and sp.role = 'NURSE' and sp.is_active
    ) or not exists (
      select 1 from public.staff_profiles sp
      join public.ward_access wa on wa.staff_id = sp.id and wa.ward_id = v_task.ward_id
      join public.shift_staff ss on ss.staff_id = sp.id and ss.shift_id = v_task.shift_id
      where sp.id = p_recipient_id and sp.role = 'NURSE' and sp.is_active
    ) then
    raise exception 'Cover request is not permitted for this task and recipient' using errcode = '42501';
  end if;
  if v_reason is not null and (length(v_reason) > 120 or v_reason not in
    ('Emergency workload', 'Competing urgent task', 'Temporary unavailability')) then
    raise exception 'Choose a preset cover reason';
  end if;
  select * into v_existing from public.cover_requests
    where task_id = p_task_id and status = 'OPEN' for update;
  if found then
    if v_existing.expires_at > clock_timestamp() then raise exception 'A cover request is already open for this task'; end if;
    update public.cover_requests set status = 'EXPIRED', responded_at = clock_timestamp() where id = v_existing.id;
    insert into public.task_events (task_id, event_type, after_state)
      values (p_task_id, 'COVER_EXPIRED', jsonb_build_object('cover_id', v_existing.id));
  end if;
  insert into public.cover_requests (task_id, requested_by, recipient_id, reason, is_emergency)
    values (p_task_id, v_actor, p_recipient_id, v_reason, coalesce(p_emergency, false)) returning id into v_id;
  insert into public.task_events (task_id, actor_id, event_type, before_state, after_state)
    values (p_task_id, v_actor, 'COVER_REQUESTED',
      jsonb_build_object('owner_id', v_actor),
      jsonb_build_object('cover_id', v_id, 'recipient_id', p_recipient_id,
        'emergency', coalesce(p_emergency, false), 'reason', v_reason));
  return v_id;
end $$;

create function public.respond_task_cover(p_cover_id uuid, p_action text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_task public.tasks%rowtype;
  v_cover public.cover_requests%rowtype;
  v_task_id uuid;
  v_now timestamptz;
begin
  -- Lock the task before its cover row, matching request_task_cover's order.
  select task_id into v_task_id from public.cover_requests where id = p_cover_id;
  if v_task_id is null or v_actor is null or p_action is null or p_action not in ('ACCEPTED', 'DECLINED', 'CANCELLED') then
    raise exception 'Cover response is not permitted' using errcode = '42501';
  end if;
  select * into v_task from public.tasks where id = v_task_id for update;
  select * into v_cover from public.cover_requests where id = p_cover_id for update;
  v_now := clock_timestamp();
  if v_cover.status <> 'OPEN' then raise exception 'Cover request is no longer open. Refresh the board.'; end if;
  if (p_action = 'CANCELLED' and v_actor <> v_cover.requested_by)
    or (p_action <> 'CANCELLED' and v_actor <> v_cover.recipient_id)
    or not exists (
      select 1 from public.staff_profiles sp
      join public.ward_access wa on wa.staff_id = sp.id and wa.ward_id = v_task.ward_id
      where sp.id = v_actor and sp.role = 'NURSE' and sp.is_active
    ) then
    raise exception 'Cover response is not permitted' using errcode = '42501';
  end if;
  if v_cover.expires_at <= v_now then
    update public.cover_requests set status = 'EXPIRED', responded_at = v_now where id = p_cover_id;
    insert into public.task_events (task_id, actor_id, event_type, after_state)
      values (v_task_id, v_actor, 'COVER_EXPIRED', jsonb_build_object('cover_id', p_cover_id));
    return jsonb_build_object('status', 'EXPIRED');
  end if;
  if v_task.current_owner_id is distinct from v_cover.requested_by
    or v_task.status not in ('PENDING', 'DELAYED') then
    update public.cover_requests set status = 'CANCELLED', responded_at = v_now where id = p_cover_id;
    insert into public.task_events (task_id, actor_id, event_type, after_state)
      values (v_task_id, v_actor, 'COVER_CANCELLED', jsonb_build_object('cover_id', p_cover_id, 'reason', 'Task changed'));
    return jsonb_build_object('status', 'CANCELLED', 'reason', 'Task changed');
  end if;
  if p_action = 'ACCEPTED' and not exists (
    select 1 from public.shift_staff ss
    join public.staff_profiles sp on sp.id = ss.staff_id and sp.role = 'NURSE' and sp.is_active
    join public.ward_access wa on wa.staff_id = sp.id and wa.ward_id = v_task.ward_id
    where ss.shift_id = v_task.shift_id and ss.staff_id = v_actor
  ) then raise exception 'Recipient is not available on this shift' using errcode = '42501'; end if;

  update public.cover_requests set status = p_action, responded_by = v_actor, responded_at = v_now where id = p_cover_id;
  if p_action = 'ACCEPTED' then
    update public.tasks set current_owner_id = v_actor where id = v_task_id;
  end if;
  insert into public.task_events (task_id, actor_id, event_type, before_state, after_state)
    values (v_task_id, v_actor, 'COVER_' || p_action,
      jsonb_build_object('owner_id', v_cover.requested_by, 'cover_id', p_cover_id),
      jsonb_build_object('owner_id', case when p_action = 'ACCEPTED' then v_actor else v_cover.requested_by end,
        'cover_id', p_cover_id, 'recipient_id', v_cover.recipient_id));
  return jsonb_build_object('status', p_action, 'owner_id', case when p_action = 'ACCEPTED' then v_actor else v_cover.requested_by end);
end $$;

create function public.expire_task_covers(p_ward_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_candidate record;
  v_cover public.cover_requests%rowtype;
  v_count integer := 0;
begin
  if auth.uid() is null or not public.can_access_ward(p_ward_id) then
    raise exception 'Cover expiry is not permitted' using errcode = '42501';
  end if;
  for v_candidate in
    select c.id, c.task_id from public.cover_requests c
    join public.tasks t on t.id = c.task_id
    where t.ward_id = p_ward_id and c.status = 'OPEN' and c.expires_at <= clock_timestamp()
    order by c.task_id, c.id
  loop
    perform 1 from public.tasks where id = v_candidate.task_id for update;
    select * into v_cover from public.cover_requests where id = v_candidate.id for update;
    if v_cover.status = 'OPEN' and v_cover.expires_at <= clock_timestamp() then
      update public.cover_requests set status = 'EXPIRED', responded_at = clock_timestamp() where id = v_cover.id;
      insert into public.task_events (task_id, event_type, after_state)
        values (v_cover.task_id, 'COVER_EXPIRED', jsonb_build_object('cover_id', v_cover.id));
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end $$;

create function public.close_cover_after_task_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_cover uuid;
begin
  if new.current_owner_id is distinct from old.current_owner_id
    or (old.status in ('PENDING', 'DELAYED') and new.status not in ('PENDING', 'DELAYED')) then
    update public.cover_requests set status = 'CANCELLED', responded_at = clock_timestamp()
      where task_id = new.id and status = 'OPEN' returning id into v_cover;
    if v_cover is not null then
      insert into public.task_events (task_id, actor_id, event_type, after_state)
        values (new.id, auth.uid(), 'COVER_CANCELLED', jsonb_build_object('cover_id', v_cover, 'reason', 'Task changed'));
    end if;
  end if;
  return new;
end $$;

create trigger task_change_closes_cover after update of current_owner_id, status on public.tasks
for each row execute function public.close_cover_after_task_change();

revoke all on function public.request_task_cover(uuid, uuid, boolean, text) from public, anon;
revoke all on function public.respond_task_cover(uuid, text) from public, anon;
revoke all on function public.expire_task_covers(uuid) from public, anon;
grant execute on function public.request_task_cover(uuid, uuid, boolean, text) to authenticated;
grant execute on function public.respond_task_cover(uuid, text) to authenticated;
grant execute on function public.expire_task_covers(uuid) to authenticated;

-- Clients receive invalidation signals and reload through their normal RLS reads.
do $$
declare v_table text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_table in array array['tasks', 'task_events', 'cover_requests', 'shift_assignment_reviews'] loop
      if not exists (select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = v_table) then
        execute format('alter publication supabase_realtime add table public.%I', v_table);
      end if;
    end loop;
  end if;
end $$;

commit;
