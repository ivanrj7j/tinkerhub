-- Single-hospital hackathon signup queue. Auth identity creation is separate
-- from staff authorization. No browser role or ward table writes are granted.

create table public.staff_onboarding_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete restrict,
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  email text not null,
  full_name text not null check (char_length(full_name) between 2 and 100),
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED')),
  requested_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references public.staff_profiles(id) on delete restrict,
  check ((status = 'PENDING' and approved_at is null and approved_by is null)
    or (status = 'APPROVED' and approved_at is not null and approved_by is not null))
);

alter table public.staff_onboarding_requests enable row level security;
revoke all on public.staff_onboarding_requests from public, anon, authenticated;
grant select on public.staff_onboarding_requests to authenticated;

create policy onboarding_request_read on public.staff_onboarding_requests for select to authenticated
using (user_id = (select auth.uid()) or
  (hospital_id = public.current_staff_hospital() and public.current_staff_role() = 'ADMIN'));

create function public.request_staff_access(p_full_name text) returns uuid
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

create function public.approve_staff_access(
  p_request_id uuid, p_role text, p_ward_id uuid, p_shift_id uuid default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_admin uuid := auth.uid();
  v_hospital uuid;
  v_request public.staff_onboarding_requests%rowtype;
begin
  select s.hospital_id into v_hospital from public.staff_profiles s
  where s.id = v_admin and s.role = 'ADMIN' and s.is_active = true;
  if v_hospital is null then raise exception 'Active Admin access is required'; end if;
  if p_role is null or p_role not in ('NURSE', 'DOCTOR') then
    raise exception 'Only Nurse or Doctor access can be approved here';
  end if;

  select * into v_request from public.staff_onboarding_requests
  where id = p_request_id for update;
  if not found or v_request.hospital_id <> v_hospital or v_request.status <> 'PENDING' then
    raise exception 'Pending request is unavailable in this hospital';
  end if;
  if not exists (select 1 from public.wards w
    where w.id = p_ward_id and w.hospital_id = v_hospital) then
    raise exception 'Choose a ward in this hospital';
  end if;
  if p_shift_id is not null and (p_role <> 'NURSE' or not exists (
    select 1 from public.shifts s where s.id = p_shift_id and s.ward_id = p_ward_id
      and s.status in ('ACTIVE', 'PLANNED') and s.ends_at > now()
  )) then raise exception 'Choose a current or planned shift in this ward for a Nurse'; end if;
  if exists (select 1 from public.staff_profiles where id = v_request.user_id) then
    raise exception 'This account already has a staff profile';
  end if;

  insert into public.staff_profiles (id, hospital_id, full_name, role)
  values (v_request.user_id, v_hospital, v_request.full_name, p_role);
  insert into public.ward_access (staff_id, ward_id, hospital_id)
  values (v_request.user_id, p_ward_id, v_hospital);
  if p_shift_id is not null then
    insert into public.shift_staff (shift_id, ward_id, staff_id)
    values (p_shift_id, p_ward_id, v_request.user_id);
  end if;
  update public.staff_onboarding_requests set status = 'APPROVED',
    approved_at = now(), approved_by = v_admin where id = v_request.id;
  return v_request.user_id;
end;
$$;

revoke all on function public.request_staff_access(text) from public, anon, authenticated;
revoke all on function public.approve_staff_access(uuid, text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.request_staff_access(text) to authenticated;
grant execute on function public.approve_staff_access(uuid, text, uuid, uuid) to authenticated;
