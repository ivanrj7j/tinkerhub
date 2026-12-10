-- Phase 03: run in SQL Editor after inviting an email in Authentication > Users.
-- Replace the three values below in the SQL Editor. Do not commit personal email edits.
-- Role must be ADMIN, DOCTOR, or NURSE. Keep the fictional demo switcher separate.
do $$
declare
  invited_email text := 'replace-with-your-invited-email@example.com';
  staff_display_name text := 'Demo Staff';
  staff_role text := 'NURSE';
  invited_id uuid;
  demo_hospital uuid := '00000000-0000-4000-8000-000000000001';
  demo_ward uuid := '00000000-0000-4000-8000-000000000002';
begin
  if invited_email = 'replace-with-your-invited-email@example.com' then
    raise exception 'Set invited_email to the exact email invited in Authentication > Users';
  end if;
  if staff_role not in ('ADMIN', 'DOCTOR', 'NURSE') then
    raise exception 'staff_role must be ADMIN, DOCTOR, or NURSE';
  end if;

  select id into invited_id from auth.users where lower(email) = lower(invited_email);
  if invited_id is null then
    raise exception 'No Auth user found for the invited email';
  end if;

  insert into public.staff_profiles (id, hospital_id, full_name, role)
  values (invited_id, demo_hospital, staff_display_name, staff_role)
  on conflict (id) do nothing;
  insert into public.ward_access (staff_id, ward_id, hospital_id)
  values (invited_id, demo_ward, demo_hospital)
  on conflict (staff_id, ward_id) do nothing;

  raise notice 'Invited account now has a staff profile and demo-ward access. Existing roles are not overwritten.';
end $$;
