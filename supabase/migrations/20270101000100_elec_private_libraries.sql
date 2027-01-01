create table public.elec_libraries (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  saved_at timestamptz not null default now(),
  payload text not null check (octet_length(payload) between 2 and 4194304)
);
create table public.elec_premium (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  store text not null check(store in ('apple','google')),
  purchase_ref text not null unique,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);
alter table public.elec_libraries enable row level security;
alter table public.elec_premium enable row level security;
revoke all on public.elec_libraries, public.elec_premium from public, anon, authenticated;
grant select, delete on public.elec_libraries to authenticated;
grant insert(payload), update(payload) on public.elec_libraries to authenticated;
grant select(owner_id,granted_at,revoked_at) on public.elec_premium to authenticated;
grant all on public.elec_libraries, public.elec_premium to service_role;
create policy own_library on public.elec_libraries for all to authenticated
using ((select auth.uid())=owner_id and (select auth.jwt()->>'is_anonymous')='false')
with check ((select auth.uid())=owner_id and (select auth.jwt()->>'is_anonymous')='false');
create policy read_own_access on public.elec_premium for select to authenticated
using ((select auth.uid())=owner_id and (select auth.jwt()->>'is_anonymous')='false');
create function public.elec_stamp_library() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  new.revision:=gen_random_uuid();
  new.saved_at:=now();
  return new;
end;
$$;
revoke execute on function public.elec_stamp_library() from public,anon,authenticated;
create trigger stamp_library before update on public.elec_libraries for each row execute function public.elec_stamp_library();
