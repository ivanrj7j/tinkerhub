-- Read-only check for the untouched fresh seed or immediately after the in-app reset.
-- Staff actions and Admin assignment confirmation intentionally change this exact split.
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
    select 1 from public.staff_profiles sp
    left join public.shift_bed_assignments sba on sba.nurse_id = sp.id and sba.ended_at is null
    left join public.tasks t on t.current_owner_id = sp.id and t.status = 'PENDING'
    where sp.role = 'NURSE'
    group by sp.id
    having count(distinct sba.id) <> 3 or count(distinct t.id) <> 6
  ) then raise exception 'Active Nurse jobs differ from the untouched fresh seed (3 beds and 6 pending tasks each). Run diagnose_fresh_roster.sql to see the distribution'; end if;
  if exists (
    select 1 from public.tasks t
    join public.shift_bed_assignments sba on sba.admission_id = t.admission_id and sba.shift_id = t.shift_id
      and sba.ended_at is null
    where t.status = 'PENDING' and t.current_owner_id is distinct from sba.nurse_id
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
