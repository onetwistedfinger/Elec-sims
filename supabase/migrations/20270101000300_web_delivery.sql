create schema elec_web;
revoke all on schema elec_web from public, anon, authenticated;
create table elec_web.releases (
  version text primary key,
  html text not null,
  active boolean not null default false
);
alter table elec_web.releases enable row level security;
revoke all on elec_web.releases from public,anon,authenticated;
create table elec_web.staging (
  version text not null, part int not null, content text not null,
  primary key(version,part)
);
alter table elec_web.staging enable row level security;
revoke all on elec_web.staging from public,anon,authenticated;

create function public.elec_web_release(build text) returns text
language plpgsql security definer set search_path='' as $$
declare page text;
begin
  if auth.uid() is null or (auth.jwt()->>'is_anonymous') is distinct from 'false'
    or not exists (
      select 1 from public.elec_premium p join auth.sessions s on s.user_id=p.owner_id
      where p.owner_id=auth.uid() and p.revoked_at is null
        and s.id::text=auth.jwt()->>'session_id'
        and (s.not_after is null or s.not_after>now())
    ) then
    raise insufficient_privilege using message='Premium required';
  end if;
  perform set_config('response.headers','[{"Cache-Control":"private, no-store"},{"Vary":"Authorization"}]',true);
  if build='status' then return 'active'; end if;
  select r.html into page from elec_web.releases r where r.version=build and r.active;
  if page is null then raise sqlstate 'PT404' using message='Release unavailable';end if;
  return page;
end $$;
revoke all on function public.elec_web_release(text) from public,anon,authenticated;
grant execute on function public.elec_web_release(text) to authenticated;
