-- Admin-controlled ward shift scheduling. Membership is separate from bed/task ownership.
begin;
create function public.sync_ward_shifts(p_ward_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.can_access_ward(p_ward_id) then
    raise exception 'Ward access is required' using errcode = '42501'; end if;
  update public.shifts set status = 'CLOSED'
  where ward_id = p_ward_id and status in ('ACTIVE', 'PLANNED') and ends_at <= now();
  update public.shifts set status = 'ACTIVE'
  where ward_id = p_ward_id and status = 'PLANNED' and starts_at <= now() and ends_at > now();
end $$;
revoke all on function public.sync_ward_shifts(uuid) from public, anon, authenticated;
grant execute on function public.sync_ward_shifts(uuid) to authenticated;

create function public.create_ward_shift(
  p_ward_id uuid, p_starts_at timestamptz, p_duration_minutes integer, p_nurse_ids uuid[]
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_hospital uuid;
  v_ends_at timestamptz;
  v_shift uuid;
  v_distinct integer;
  v_valid integer;
begin
  select hospital_id into v_hospital from public.staff_profiles
  where id = v_actor and role = 'ADMIN' and is_active;
  if v_hospital is null then raise exception 'Active Admin access is required' using errcode = '42501'; end if;
  if p_ward_id is null or not exists (
    select 1 from public.wards where id = p_ward_id and hospital_id = v_hospital and status = 'ACTIVE'
  ) then raise exception 'Choose a ward in your hospital'; end if;
  if p_duration_minutes is null or p_duration_minutes < 30 or p_duration_minutes > 1440
    or p_starts_at is null or p_starts_at < now() - interval '5 minutes' then
    raise exception 'Choose a current or future start and a duration of 30 minutes to 24 hours';
  end if;
  v_ends_at := p_starts_at + p_duration_minutes * interval '1 minute';
  if p_nurse_ids is null or cardinality(p_nurse_ids) = 0 then
    raise exception 'Choose at least one Nurse'; end if;
  select count(distinct staff_id) into v_distinct from unnest(p_nurse_ids) as selected(staff_id);
  if v_distinct <> cardinality(p_nurse_ids) then raise exception 'Nurses must be unique'; end if;
  select count(*) into v_valid from public.staff_profiles sp
  join public.ward_access wa on wa.staff_id = sp.id and wa.ward_id = p_ward_id
  where sp.id = any(p_nurse_ids) and sp.hospital_id = v_hospital and sp.role = 'NURSE' and sp.is_active;
  if v_valid <> v_distinct then raise exception 'Every selected Nurse needs active ward access'; end if;

  perform 1 from public.wards where id = p_ward_id for update;
  if exists (select 1 from public.shifts s where s.ward_id = p_ward_id
    and s.status in ('ACTIVE', 'PLANNED') and s.starts_at < v_ends_at and s.ends_at > p_starts_at)
  then raise exception 'This ward already has a shift in that time window'; end if;
  insert into public.shifts (ward_id, starts_at, ends_at, status)
  values (p_ward_id, p_starts_at, v_ends_at, case when p_starts_at <= now() then 'ACTIVE' else 'PLANNED' end)
  returning id into v_shift;
  insert into public.shift_staff (shift_id, ward_id, staff_id)
  select v_shift, p_ward_id, staff_id from unnest(p_nurse_ids) as selected(staff_id);
  return v_shift;
end $$;
revoke all on function public.create_ward_shift(uuid, timestamptz, integer, uuid[]) from public, anon, authenticated;
grant execute on function public.create_ward_shift(uuid, timestamptz, integer, uuid[]) to authenticated;
commit;
