-- One-time reset for the dedicated fictional Ward Coordination project.
-- Review the account preview below before running. This removes public data and
-- all app Auth users in this dedicated fictional project. Schema stays.
begin;

do $$
begin
  if (select count(*) from public.hospitals) <> 1
    or not exists (select 1 from public.hospitals where id = '00000000-0000-4000-8000-000000000001')
    or exists (select 1 from public.wards where hospital_id <> '00000000-0000-4000-8000-000000000001')
  then
    raise exception 'Reset refused: this is not the expected single fictional hospital project';
  end if;
end $$;

truncate table
  public.medication_events, public.medication_requests, public.medication_catalog,
  public.cover_requests, public.task_events, public.tasks,
  public.admission_task_overrides, public.task_templates,
  public.shift_assignment_reviews, public.shift_bed_assignments, public.shift_staff,
  public.bed_assignments, public.admissions, public.patients,
  public.staff_onboarding_requests, public.ward_access, public.staff_profiles,
  public.shifts, public.demo_settings, public.beds, public.wards, public.hospitals;

delete from auth.users;

select count(*) as remaining_auth_users from auth.users;
commit;
