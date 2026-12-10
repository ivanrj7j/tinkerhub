-- After the guarded reset and creation of testadmin1@test.com in Auth.
-- This creates only the fictional location and Admin access, so the Admin can
-- approve the other newly signed-up accounts. The fresh roster seed can follow.
begin;
do $$
begin
  if exists (select 1 from public.hospitals where id <> '00000000-0000-4000-8000-000000000001')
    or exists (select 1 from public.beds)
    or exists (select 1 from public.patients)
    or exists (select 1 from public.tasks)
  then raise exception 'Run the guarded fictional reset before bootstrapping'; end if;
  if not exists (select 1 from auth.users where lower(email) = 'testadmin1@test.com') then
    raise exception 'Create testadmin1@test.com in Auth first';
  end if;
end $$;

insert into public.hospitals (id, name, timezone, status)
values ('00000000-0000-4000-8000-000000000001', 'Fictional Teaching Hospital', 'Asia/Kolkata', 'ACTIVE')
on conflict (id) do nothing;

insert into public.wards (id, hospital_id, name, ward_type, status)
values ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001',
  'General Medicine Ward', 'GENERAL_MEDICINE', 'ACTIVE')
on conflict (id) do nothing;

insert into public.staff_profiles (id, hospital_id, full_name, role, is_active)
select id, '00000000-0000-4000-8000-000000000001', 'Ward Admin One', 'ADMIN', true
from auth.users where lower(email) = 'testadmin1@test.com'
on conflict (id) do update set full_name = excluded.full_name, role = 'ADMIN', is_active = true;

insert into public.ward_access (staff_id, ward_id, hospital_id)
select id, '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001'
from auth.users where lower(email) = 'testadmin1@test.com'
on conflict (staff_id, ward_id) do nothing;
commit;
