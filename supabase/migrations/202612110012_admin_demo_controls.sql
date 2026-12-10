-- Admin-only recurring rules and presentation clock for the fictional ward.
begin;

revoke all on table public.task_templates, public.admission_task_overrides, public.demo_settings from public, anon, authenticated;
grant select on table public.task_templates, public.admission_task_overrides, public.demo_settings to authenticated;

create table public.admin_rule_events (
  id uuid primary key default gen_random_uuid(),
  ward_id uuid not null references public.wards(id) on delete restrict,
  admission_id uuid references public.admissions(id) on delete restrict,
  template_id uuid references public.task_templates(id) on delete restrict,
  actor_id uuid not null references public.staff_profiles(id) on delete restrict,
  event_type text not null check (event_type in ('TEMPLATE_SAVED', 'ADMISSION_RULE_SAVED')),
  detail text not null,
  occurred_at timestamptz not null default now()
);
create index admin_rule_events_by_ward_time on public.admin_rule_events(ward_id, occurred_at desc);
alter table public.admin_rule_events enable row level security;
revoke all on table public.admin_rule_events from public, anon, authenticated;
grant select on table public.admin_rule_events to authenticated;
create policy admin_rule_event_read on public.admin_rule_events for select to authenticated
using (public.can_access_ward(ward_id));

create function public.save_ward_task_template(
  p_ward_id uuid, p_template_id uuid, p_title text, p_category text,
  p_interval_minutes integer, p_priority text, p_estimated_minutes integer, p_is_active boolean
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null or not exists (
    select 1 from public.staff_profiles s join public.wards w on w.hospital_id = s.hospital_id
    where s.id = auth.uid() and s.role = 'ADMIN' and s.is_active and w.id = p_ward_id
  ) then raise exception 'Admin ward access is required' using errcode = '42501'; end if;
  if nullif(btrim(p_title), '') is null or nullif(btrim(p_category), '') is null
    or length(p_title) > 100 or length(p_category) > 40
    or p_interval_minutes is null or p_interval_minutes < 1
    or p_estimated_minutes is null or p_estimated_minutes < 1
    or p_priority is null or p_priority not in ('ROUTINE', 'HIGH', 'CRITICAL') or p_is_active is null
  then raise exception 'Enter a valid title, category, interval, effort, priority, and active state'; end if;
  if p_template_id is null then
    insert into public.task_templates (ward_id, title, category, interval_minutes, priority, estimated_minutes, is_active)
    values (p_ward_id, btrim(p_title), btrim(p_category), p_interval_minutes, p_priority, p_estimated_minutes, p_is_active)
    returning id into v_id;
  else
    update public.task_templates set title = btrim(p_title), category = btrim(p_category),
      interval_minutes = p_interval_minutes, schedule_times = null,
      priority = p_priority, estimated_minutes = p_estimated_minutes, is_active = p_is_active
    where id = p_template_id and ward_id = p_ward_id returning id into v_id;
    if v_id is null then raise exception 'Template is outside this ward'; end if;
  end if;
  insert into public.admin_rule_events (ward_id, template_id, actor_id, event_type, detail)
  values (p_ward_id, v_id, auth.uid(), 'TEMPLATE_SAVED',
    'Template ' || btrim(p_title) || ' saved for future occurrences');
  return v_id;
end $$;

create function public.save_admission_task_override(
  p_admission_id uuid, p_template_id uuid, p_is_paused boolean,
  p_interval_minutes integer, p_note text
) returns void language plpgsql security definer set search_path = '' as $$
declare v_ward uuid;
begin
  select a.ward_id into v_ward from public.admissions a where a.id = p_admission_id and a.status = 'ACTIVE';
  if auth.uid() is null or v_ward is null or not exists (
    select 1 from public.staff_profiles s join public.wards w on w.hospital_id = s.hospital_id
    where s.id = auth.uid() and s.role = 'ADMIN' and s.is_active and w.id = v_ward
  ) then raise exception 'Admin ward access is required' using errcode = '42501'; end if;
  if not exists (select 1 from public.task_templates where id = p_template_id and ward_id = v_ward)
    or p_is_paused is null or (p_interval_minutes is not null and p_interval_minutes < 1)
    or length(coalesce(p_note, '')) > 250
  then raise exception 'Choose a ward template and valid admission override'; end if;
  insert into public.admission_task_overrides
    (admission_id, template_id, ward_id, is_paused, interval_minutes, schedule_times, note)
  values (p_admission_id, p_template_id, v_ward, p_is_paused, p_interval_minutes, null, nullif(btrim(p_note), ''))
  on conflict (admission_id, template_id) do update set is_paused = excluded.is_paused,
    interval_minutes = excluded.interval_minutes, schedule_times = null,
    note = excluded.note, updated_at = now();
  insert into public.admin_rule_events (ward_id, admission_id, template_id, actor_id, event_type, detail)
  values (v_ward, p_admission_id, p_template_id, auth.uid(), 'ADMISSION_RULE_SAVED',
    case when p_is_paused then 'Future task occurrences paused for this admission'
      when p_interval_minutes is not null then 'Admission repeat interval set to ' || p_interval_minutes || ' minutes'
      else 'Admission uses the ward template interval' end);
end $$;

create function public.set_ward_demo_offset(p_ward_id uuid, p_minutes integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_ward_id is distinct from '00000000-0000-4000-8000-000000000002'::uuid
    or auth.uid() is null or not exists (
    select 1 from public.staff_profiles s join public.wards w on w.hospital_id = s.hospital_id
    where s.id = auth.uid() and s.role = 'ADMIN' and s.is_active
      and s.hospital_id = '00000000-0000-4000-8000-000000000001'::uuid and w.id = p_ward_id
  ) then raise exception 'Admin ward access is required' using errcode = '42501'; end if;
  if p_minutes is null or p_minutes < 0 or p_minutes > 720 then
    raise exception 'Choose a demo offset from 0 to 12 hours'; end if;
  insert into public.demo_settings (ward_id, time_offset_minutes)
  values (p_ward_id, p_minutes)
  on conflict (ward_id) do update set time_offset_minutes = excluded.time_offset_minutes, updated_at = now();
end $$;

revoke all on function public.save_ward_task_template(uuid,uuid,text,text,integer,text,integer,boolean) from public, anon, authenticated;
revoke all on function public.save_admission_task_override(uuid,uuid,boolean,integer,text) from public, anon, authenticated;
revoke all on function public.set_ward_demo_offset(uuid,integer) from public, anon, authenticated;
grant execute on function public.save_ward_task_template(uuid,uuid,text,text,integer,text,integer,boolean) to authenticated;
grant execute on function public.save_admission_task_override(uuid,uuid,boolean,integer,text) to authenticated;
grant execute on function public.set_ward_demo_offset(uuid,integer) to authenticated;

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'demo_settings') then
    alter publication supabase_realtime add table public.demo_settings;
  end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'admin_rule_events') then
    alter publication supabase_realtime add table public.admin_rule_events;
  end if;
end $$;
commit;
