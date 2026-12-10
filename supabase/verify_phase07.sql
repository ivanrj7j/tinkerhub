-- Read-only Phase 07 installation checks. Run after migration 008.
do $$
declare v_name text;
begin
  if not exists (select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'cover_requests' and column_name = 'is_emergency')
    or not exists (select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'cover_requests' and column_name = 'expires_at') then
    raise exception 'Cover priority or expiry columns are missing';
  end if;
  foreach v_name in array array[
    'request_task_cover(uuid,uuid,boolean,text)',
    'respond_task_cover(uuid,text)',
    'expire_task_covers(uuid)'
  ] loop
    if not exists (select 1 from pg_proc p
      where p.oid = ('public.' || v_name)::regprocedure
        and p.prosecdef
        and replace(replace(coalesce(array_to_string(p.proconfig, ','), ''), '"', ''), '''', '') like '%search_path=') then
      raise exception 'Cover RPC requires SECURITY DEFINER and an empty search_path: %', v_name;
    end if;
    if has_function_privilege('anon', ('public.' || v_name)::regprocedure, 'EXECUTE')
      or not has_function_privilege('authenticated', ('public.' || v_name)::regprocedure, 'EXECUTE') then
      raise exception 'Cover RPC grants are incorrect: %', v_name;
    end if;
  end loop;
  if not exists (select 1 from pg_trigger
    where tgname = 'task_change_closes_cover' and tgrelid = 'public.tasks'::regclass and not tgisinternal) then
    raise exception 'Task change cover cleanup trigger is missing';
  end if;
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise exception 'Supabase Realtime publication is missing';
  end if;
  if (select count(*) from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public'
      and tablename = any(array['tasks','task_events','cover_requests','shift_assignment_reviews'])) <> 4 then
    raise exception 'Phase 07 live tables are not all in the Realtime publication';
  end if;
end $$;
