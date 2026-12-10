-- Phase 03: authenticated read scope. Client writes remain denied until their
-- feature transitions and actor checks are implemented in later phases.

create function public.current_staff_hospital() returns uuid
language sql stable security definer set search_path = '' as $$
  select hospital_id from public.staff_profiles
  where id = (select auth.uid()) and is_active = true
$$;

create function public.current_staff_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.staff_profiles
  where id = (select auth.uid()) and is_active = true
$$;

create function public.can_access_ward(target_ward uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.wards w
    join public.staff_profiles s on s.hospital_id = w.hospital_id
    where w.id = target_ward and s.id = (select auth.uid()) and s.is_active = true
      and (s.role = 'ADMIN' or exists (
        select 1 from public.ward_access a where a.staff_id = s.id and a.ward_id = w.id
      ))
  )
$$;

create function public.can_view_staff(target_staff uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff_profiles viewer
    join public.staff_profiles target on target.id = target_staff and target.hospital_id = viewer.hospital_id
    where viewer.id = (select auth.uid()) and viewer.is_active = true
      and (viewer.id = target.id or viewer.role = 'ADMIN' or exists (
        select 1 from public.ward_access a
        where a.staff_id = target.id and public.can_access_ward(a.ward_id)
      ))
  )
$$;

create function public.can_view_patient(target_patient uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.patients p
    join public.staff_profiles s on s.hospital_id = p.hospital_id
    where p.id = target_patient and s.id = (select auth.uid()) and s.is_active = true
      and (s.role = 'ADMIN' or exists (
        select 1 from public.admissions a
        where a.patient_id = p.id and public.can_access_ward(a.ward_id)
      ))
  )
$$;

revoke all on function public.current_staff_hospital() from public, anon;
revoke all on function public.current_staff_role() from public, anon;
revoke all on function public.can_access_ward(uuid) from public, anon;
revoke all on function public.can_view_staff(uuid) from public, anon;
revoke all on function public.can_view_patient(uuid) from public, anon;
grant execute on function public.current_staff_hospital() to authenticated;
grant execute on function public.current_staff_role() to authenticated;
grant execute on function public.can_access_ward(uuid) to authenticated;
grant execute on function public.can_view_staff(uuid) to authenticated;
grant execute on function public.can_view_patient(uuid) to authenticated;

create policy staff_read on public.staff_profiles for select to authenticated
using (public.can_view_staff(id));
create policy hospital_read on public.hospitals for select to authenticated
using (id = public.current_staff_hospital());
create policy ward_access_read on public.ward_access for select to authenticated
using (staff_id = (select auth.uid()) or (hospital_id = public.current_staff_hospital() and public.current_staff_role() = 'ADMIN'));
create policy ward_read on public.wards for select to authenticated
using (public.can_access_ward(id));
create policy bed_read on public.beds for select to authenticated
using (public.can_access_ward(ward_id));
create policy patient_read on public.patients for select to authenticated
using (public.can_view_patient(id));
create policy admission_read on public.admissions for select to authenticated
using (public.can_access_ward(ward_id));
create policy bed_assignment_read on public.bed_assignments for select to authenticated
using (public.can_access_ward(ward_id));
create policy shift_read on public.shifts for select to authenticated
using (public.can_access_ward(ward_id));
create policy shift_staff_read on public.shift_staff for select to authenticated
using (public.can_access_ward(ward_id));
create policy shift_bed_assignment_read on public.shift_bed_assignments for select to authenticated
using (public.can_access_ward(ward_id));
create policy task_template_read on public.task_templates for select to authenticated
using (public.can_access_ward(ward_id));
create policy task_override_read on public.admission_task_overrides for select to authenticated
using (public.can_access_ward(ward_id));
create policy task_read on public.tasks for select to authenticated
using (public.can_access_ward(ward_id));
create policy task_event_read on public.task_events for select to authenticated
using (exists (select 1 from public.tasks t where t.id = task_id and public.can_access_ward(t.ward_id)));
create policy cover_request_read on public.cover_requests for select to authenticated
using (exists (select 1 from public.tasks t where t.id = task_id and public.can_access_ward(t.ward_id)));
create policy medication_catalog_read on public.medication_catalog for select to authenticated
using (hospital_id = public.current_staff_hospital());
create policy medication_request_read on public.medication_requests for select to authenticated
using (public.can_access_ward(ward_id));
create policy medication_event_read on public.medication_events for select to authenticated
using (exists (select 1 from public.medication_requests r where r.id = request_id and public.can_access_ward(r.ward_id)));
create policy demo_settings_read on public.demo_settings for select to authenticated
using (public.can_access_ward(ward_id));
