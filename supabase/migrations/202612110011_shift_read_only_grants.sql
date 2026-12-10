-- Keep direct shift table access read-only; shift changes use security-definer RPCs.
begin;

revoke all on table public.shifts, public.shift_staff from public, anon, authenticated;
grant select on table public.shifts, public.shift_staff to authenticated;

commit;
