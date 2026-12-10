-- Read-only Admin shift RPC installation check. Run after migration 010.
do $$
begin
  if to_regprocedure('public.create_ward_shift(uuid,timestamptz,integer,uuid[])') is null then
    raise exception 'Admin shift scheduling function is missing'; end if;
  if to_regprocedure('public.sync_ward_shifts(uuid)') is null then
    raise exception 'Shift transition function is missing'; end if;
  if not has_function_privilege('authenticated', 'public.create_ward_shift(uuid,timestamptz,integer,uuid[])', 'EXECUTE')
    or has_function_privilege('anon', 'public.create_ward_shift(uuid,timestamptz,integer,uuid[])', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.sync_ward_shifts(uuid)', 'EXECUTE')
    or has_function_privilege('anon', 'public.sync_ward_shifts(uuid)', 'EXECUTE')
  then raise exception 'Shift scheduling RPC grants are incorrect'; end if;
  if not has_table_privilege('authenticated', 'public.shifts', 'SELECT')
    or not has_table_privilege('authenticated', 'public.shift_staff', 'SELECT')
    or has_table_privilege('anon', 'public.shifts', 'SELECT')
    or has_table_privilege('anon', 'public.shift_staff', 'SELECT')
    or has_table_privilege('authenticated', 'public.shifts', 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    or has_table_privilege('authenticated', 'public.shift_staff', 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    or has_table_privilege('anon', 'public.shifts', 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    or has_table_privilege('anon', 'public.shift_staff', 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
  then raise exception 'Direct shift table writes must remain denied'; end if;
end $$;

select w.name as ward,
  count(distinct sp.id) filter (where sp.role = 'NURSE' and sp.is_active) as active_nurses_with_access,
  count(distinct s.id) filter (where s.status in ('ACTIVE', 'PLANNED') and s.ends_at > now()) as current_or_planned_shifts
from public.wards w
left join public.ward_access wa on wa.ward_id = w.id
left join public.staff_profiles sp on sp.id = wa.staff_id
left join public.shifts s on s.ward_id = w.id
group by w.id, w.name
order by w.name;
