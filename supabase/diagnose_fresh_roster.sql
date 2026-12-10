-- Read-only snapshot when the exact fresh-seed verifier fails. No data is changed.
select u.email, sp.full_name,
  count(distinct sba.id) filter (where sba.ended_at is null) as active_beds,
  count(distinct sba.id) as all_bed_assignment_rows,
  count(distinct t.id) filter (where t.status = 'PENDING') as pending_tasks,
  count(distinct t.id) filter (where t.status = 'DELAYED') as delayed_tasks,
  count(distinct t.id) as all_task_rows
from public.staff_profiles sp
join auth.users u on u.id = sp.id
left join public.shift_bed_assignments sba on sba.nurse_id = sp.id
left join public.tasks t on t.current_owner_id = sp.id
where sp.role = 'NURSE'
group by u.email, sp.full_name
order by u.email;

select count(*) filter (where confirmed_at is not null) as confirmed_assignment_reviews,
  count(*) as all_assignment_reviews
from public.shift_assignment_reviews;
