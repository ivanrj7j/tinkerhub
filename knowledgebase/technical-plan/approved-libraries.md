# Approved libraries

This is the agreed starter set for the current project. Keep dependency count low during the hackathon; optional packages are only added when a planned screen needs them.

| Area | Approved choice | Planned use |
|---|---|---|
| Frontend starter | Vite + React + TypeScript | Single responsive web app |
| Styling/components | Tailwind CSS + shadcn/ui | Fast, consistent, editable UI components |
| Icons | Lucide React | Task, alert, navigation, and status icons |
| Supabase | `@supabase/supabase-js` | Auth, authorized database access, Realtime subscriptions |
| Server state | TanStack Query (optional but recommended) | Loading, cache refresh, mutation state, and refreshing after realtime events |
| Forms | React Hook Form + Zod (selectively) | Shift, task template, and invite forms |
| Client routing | React Router | My Tasks, Ward, Handover, Admin, and Doctor views |
| Date/time | `date-fns` | Due windows, shift times, display formatting |
| API | FastAPI + Pydantic | Workload suggestion endpoint and request/response validation |
| Supabase from Python | `supabase-py` only if needed | Optional server-side Supabase operations; not required if FastAPI only receives anonymized scoring inputs |
| Charts | None initially | Use simple labeled workload bars and summary counts |
| Global state | None initially | React local state plus TanStack Query where needed |

## Avoid adding initially

- Redux/Zustand unless shared client-only state becomes unwieldy.
- A charting library for the small number of operational summaries.
- A full table/grid library for the custom 41-bed board.
- A second backend framework or duplicated validation layer.
- Offline synchronization or a CRDT package; the agreed MVP only displays connection state and does not accept offline edits.

## References

- [Vite React support](https://vite.dev/guide/features)
- [shadcn/ui installation](https://ui.shadcn.com/docs/installation)
- [shadcn/ui manual dependencies](https://ui.shadcn.com/docs/installation/manual)
- [Supabase React Auth quickstart](https://supabase.com/docs/guides/auth/quickstarts/react)
- [Supabase Realtime Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes)
- [Supabase Realtime subscription guidance](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes)
- [TanStack Query React installation](https://tanstack.com/query/latest/docs/framework/react/installation)

## Related nodes

- [System boundaries](system-boundaries.md)
- [12-phase development plan](../development-plan/12-phase-plan/README.md)
