-- Phase 08: fictional communication only. Approval is not an order or administration.
begin;

create unique index medication_one_pending_item_per_admission
on public.medication_requests(admission_id, catalog_id) where status = 'PENDING';

create function public.request_medication_communication(p_admission_id uuid, p_catalog_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_ward uuid;
  v_hospital uuid;
  v_request uuid;
begin
  select a.ward_id, a.hospital_id into v_ward, v_hospital
  from public.admissions a where a.id = p_admission_id and a.status = 'ACTIVE';
  if v_actor is null or v_ward is null or not exists (
    select 1 from public.staff_profiles s join public.ward_access wa on wa.staff_id = s.id
    where s.id = v_actor and s.role = 'NURSE' and s.is_active
      and s.hospital_id = v_hospital and wa.ward_id = v_ward
  ) or not exists (
    select 1 from public.medication_catalog c
    where c.id = p_catalog_id and c.hospital_id = v_hospital and c.is_active
  ) then raise exception 'An active ward Nurse and a listed fictional item are required' using errcode = '42501'; end if;

  insert into public.medication_requests
    (hospital_id, ward_id, admission_id, catalog_id, requested_by)
  values (v_hospital, v_ward, p_admission_id, p_catalog_id, v_actor)
  returning id into v_request;
  insert into public.medication_events (request_id, actor_id, event_type, event_data)
  values (v_request, v_actor, 'REQUESTED', jsonb_build_object('catalog_id', p_catalog_id));
  return v_request;
end $$;

create function public.respond_medication_communication(p_request_id uuid, p_reply text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_request public.medication_requests%rowtype;
begin
  if p_reply is null or p_reply not in ('APPROVED', 'REJECTED', 'COMING_NOW', 'SEND_JUNIOR_RESIDENT') then
    raise exception 'Choose a listed reply'; end if;
  select * into v_request from public.medication_requests where id = p_request_id for update;
  if v_actor is null or v_request.id is null or v_request.status <> 'PENDING' or not exists (
    select 1 from public.staff_profiles s join public.ward_access wa on wa.staff_id = s.id
    where s.id = v_actor and s.role = 'DOCTOR' and s.is_active
      and s.hospital_id = v_request.hospital_id and wa.ward_id = v_request.ward_id
  ) then raise exception 'Only an authorized Doctor can answer a pending request' using errcode = '42501'; end if;
  update public.medication_requests set status = 'RESPONDED', doctor_reply = p_reply,
    responded_by = v_actor, responded_at = now() where id = p_request_id;
  insert into public.medication_events (request_id, actor_id, event_type, event_data)
  values (p_request_id, v_actor, 'DOCTOR_RESPONDED', jsonb_build_object('reply', p_reply));
end $$;

create function public.report_medication_outcome(p_request_id uuid, p_outcome text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_request public.medication_requests%rowtype;
begin
  if p_outcome is null or p_outcome not in ('ADMINISTERED', 'HELD', 'NOT_ADMINISTERED', 'CANCELLED') then
    raise exception 'Choose a listed report'; end if;
  select * into v_request from public.medication_requests where id = p_request_id for update;
  if v_actor is null or v_request.id is null or v_request.status <> 'RESPONDED'
    or v_request.nurse_outcome is not null or not exists (
      select 1 from public.staff_profiles s join public.ward_access wa on wa.staff_id = s.id
      where s.id = v_actor and s.role = 'NURSE' and s.is_active
        and s.hospital_id = v_request.hospital_id and wa.ward_id = v_request.ward_id
    ) then raise exception 'Only an authorized ward Nurse can report an unanswered outcome' using errcode = '42501'; end if;
  update public.medication_requests set nurse_outcome = p_outcome,
    outcome_by = v_actor, outcome_at = now(),
    status = case when p_outcome = 'CANCELLED' then 'CANCELLED' else status end
  where id = p_request_id;
  insert into public.medication_events (request_id, actor_id, event_type, event_data)
  values (p_request_id, v_actor, 'NURSE_REPORTED', jsonb_build_object('outcome', p_outcome));
end $$;

revoke all on function public.request_medication_communication(uuid, uuid) from public, anon, authenticated;
revoke all on function public.respond_medication_communication(uuid, text) from public, anon, authenticated;
revoke all on function public.report_medication_outcome(uuid, text) from public, anon, authenticated;
grant execute on function public.request_medication_communication(uuid, uuid) to authenticated;
grant execute on function public.respond_medication_communication(uuid, text) to authenticated;
grant execute on function public.report_medication_outcome(uuid, text) to authenticated;

do $$
declare v_table text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_table in array array['medication_requests', 'medication_events'] loop
      if not exists (select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = v_table) then
        execute format('alter publication supabase_realtime add table public.%I', v_table);
      end if;
    end loop;
  end if;
end $$;
commit;
