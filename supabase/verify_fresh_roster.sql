-- Read-only checks after seed_fresh_roster.sql.
do $$
begin
  if (select count(*) from public.hospitals) <> 1
    or (select count(*) from public.wards) <> 1
    or (select count(*) from public.beds) <> 41
    or (select count(*) from public.admissions where status = 'ACTIVE') <> 21
    or (select count(*) from public.shift_bed_assignments where ended_at is null) <> 21
    or (select count(*) from public.tasks where status = 'PENDING') <> 42
    or (select count(*) from public.medication_requests where status = 'PENDING') <> 4
    or (select count(*) from public.staff_profiles where role = 'ADMIN') <> 1
    or (select count(*) from public.staff_profiles where role = 'DOCTOR') <> 2
    or (select count(*) from public.staff_profiles where role = 'NURSE') <> 7
  then raise exception 'Fresh roster counts do not match the plan'; end if;
  if exists (
    select nurse_id from public.shift_bed_assignments
    group by nurse_id having count(*) <> 3
  ) or exists (
    select current_owner_id from public.tasks
    group by current_owner_id having count(*) <> 6
  ) then raise exception 'Nurse jobs are not distributed 3 beds and 6 tasks each'; end if;
  if exists (
    select 1 from public.tasks t
    join public.shift_bed_assignments sba on sba.admission_id = t.admission_id and sba.shift_id = t.shift_id
    where t.current_owner_id <> sba.nurse_id
  ) then raise exception 'Task owner differs from shift bed assignment'; end if;
  if exists (select 1 from public.patients where mrn not like 'TEST-P%')
    or exists (select 1 from public.tasks where title ilike '%demo%')
  then raise exception 'Earlier seed data remains'; end if;
end $$;

select s.role, u.email, s.full_name,
  count(distinct sba.id) as assigned_beds, count(distinct t.id) as open_tasks
from public.staff_profiles s
join auth.users u on u.id = s.id
left join public.shift_bed_assignments sba on sba.nurse_id = s.id and sba.ended_at is null
left join public.tasks t on t.current_owner_id = s.id and t.status in ('PENDING', 'DELAYED')
group by s.role, u.email, s.full_name
order by s.role, u.email;
