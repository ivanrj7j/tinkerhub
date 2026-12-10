-- Apply after 006, including when 006 was already run. PostgreSQL versions
-- used by Supabase do not support min(uuid), so replace that request function.
-- Add a restricted way to put an existing Nurse into an authorized shift.

create or replace function public.request_staff_access(p_full_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_hospital uuid;
  v_hospital_count integer;
  v_name text := btrim(regexp_replace(coalesce(p_full_name, ''), '[[:space:]]+', ' ', 'g'));
  v_request_id uuid;
begin
  if v_user is null then raise exception 'Sign in before requesting staff access'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'Enter a name between 2 and 100 characters';
  end if;
  if exists (select 1 from public.staff_profiles where id = v_user) then
    raise exception 'This account already has a staff profile';
  end if;
  select u.email into v_email from auth.users u where u.id = v_user;
  if v_email is null or btrim(v_email) = '' then raise exception 'An email account is required'; end if;
  select count(*) into v_hospital_count from public.hospitals;
  if v_hospital_count <> 1 then
    raise exception 'Self signup requires exactly one configured hospital';
  end if;
  select id into v_hospital from public.hospitals limit 1;
  insert into public.staff_onboarding_requests (user_id, hospital_id, email, full_name)
  values (v_user, v_hospital, v_email, v_name)
  on conflict (user_id) do update set full_name = excluded.full_name, email = excluded.email
    where public.staff_onboarding_requests.status = 'PENDING'
  returning id into v_request_id;
  if v_request_id is null then raise exception 'This access request has already been reviewed'; end if;
  return v_request_id;
end;
$$;

create function public.add_nurse_to_shift(p_staff_id uuid, p_shift_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_admin uuid := auth.uid();
  v_hospital uuid;
  v_ward uuid;
begin
  select s.hospital_id into v_hospital from public.staff_profiles s
  where s.id = v_admin and s.role = 'ADMIN' and s.is_active = true;
  if v_hospital is null then raise exception 'Active Admin access is required'; end if;
  select s.ward_id into v_ward from public.shifts s
  join public.wards w on w.id = s.ward_id
  where s.id = p_shift_id and w.hospital_id = v_hospital
    and s.status in ('ACTIVE', 'PLANNED') and s.ends_at > now();
  if v_ward is null then raise exception 'Choose a current or planned shift in this hospital'; end if;
  if not exists (
    select 1 from public.staff_profiles n
    join public.ward_access a on a.staff_id = n.id and a.ward_id = v_ward
    where n.id = p_staff_id and n.hospital_id = v_hospital
      and n.role = 'NURSE' and n.is_active = true
  ) then raise exception 'Choose an active Nurse with access to this ward'; end if;
  insert into public.shift_staff (shift_id, ward_id, staff_id)
  values (p_shift_id, v_ward, p_staff_id)
  on conflict (shift_id, staff_id) do nothing;
end;
$$;

revoke all on function public.add_nurse_to_shift(uuid, uuid) from public, anon, authenticated;
grant execute on function public.add_nurse_to_shift(uuid, uuid) to authenticated;
