alter table public.elec_premium drop constraint elec_premium_store_check,
  add constraint elec_premium_store_check check (store in ('apple','google','developer'));

-- Keep the existing owner and non-anonymous checks in force for all operations.
create policy premium_library on public.elec_libraries as restrictive for all to authenticated
using (exists (select 1 from public.elec_premium p
  where p.owner_id=(select auth.uid()) and p.revoked_at is null))
with check (exists (select 1 from public.elec_premium p
  where p.owner_id=(select auth.uid()) and p.revoked_at is null));
