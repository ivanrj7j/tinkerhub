-- Read-only Phase 08 installation checks. Run after migration 009.
do $$
begin
  if to_regprocedure('public.request_medication_communication(uuid,uuid)') is null
    or to_regprocedure('public.respond_medication_communication(uuid,text)') is null
    or to_regprocedure('public.report_medication_outcome(uuid,text)') is null
  then raise exception 'Medication communication functions are missing'; end if;
  if to_regclass('public.medication_one_pending_item_per_admission') is null then
    raise exception 'Pending duplicate index is missing'; end if;
  if not has_function_privilege('authenticated', 'public.request_medication_communication(uuid,uuid)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.respond_medication_communication(uuid,text)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.report_medication_outcome(uuid,text)', 'EXECUTE')
  then raise exception 'Authenticated RPC execution grant is missing'; end if;
  if has_table_privilege('authenticated', 'public.medication_requests', 'INSERT,UPDATE,DELETE')
    or has_table_privilege('authenticated', 'public.medication_events', 'INSERT,UPDATE,DELETE')
  then raise exception 'Direct browser medication writes must remain denied'; end if;
end $$;
select tablename from pg_publication_tables
where pubname = 'supabase_realtime' and schemaname = 'public'
  and tablename in ('medication_requests', 'medication_events')
order by tablename;
