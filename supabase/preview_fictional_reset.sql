-- Read-only preview. Run in the Supabase SQL Editor before reset_fictional_project.sql.
select 'hospital' as kind, name as label from public.hospitals
union all select 'ward', name from public.wards
union all select 'staff account', u.email from auth.users u
  join public.staff_profiles s on s.id = u.id
union all select 'onboarding account', u.email from auth.users u
  join public.staff_onboarding_requests r on r.user_id = u.id
union all select 'unlinked Auth account', u.email from auth.users u
  where not exists (select 1 from public.staff_profiles s where s.id = u.id)
    and not exists (select 1 from public.staff_onboarding_requests r where r.user_id = u.id)
order by kind, label;

select 'beds' as kind, count(*) as rows from public.beds
union all select 'patients', count(*) from public.patients
union all select 'admissions', count(*) from public.admissions
union all select 'shifts', count(*) from public.shifts
union all select 'tasks', count(*) from public.tasks
union all select 'cover requests', count(*) from public.cover_requests
union all select 'medication requests', count(*) from public.medication_requests;
