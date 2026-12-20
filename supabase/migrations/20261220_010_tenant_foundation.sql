-- V0.10: owner-only tenant foundation. Run in the dedicated SitoVela project.
-- Additive, transactional; no changes to Auth users or V0.08 lead records.
begin;
create table if not exists public.sitovela_workspaces (
 id uuid primary key default pg_catalog.gen_random_uuid(),
 owner_user_id uuid not null unique references auth.users(id) on delete restrict,
 name text not null check (name = pg_catalog.btrim(name) and pg_catalog.char_length(name) between 1 and 120 and name !~ '[[:cntrl:]]'),
 created_at timestamptz not null default pg_catalog.now()
);
create table if not exists public.sitovela_websites (
 id uuid primary key default pg_catalog.gen_random_uuid(),
 workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 request_id uuid not null,
 name text not null check (name = pg_catalog.btrim(name) and pg_catalog.char_length(name) between 1 and 120 and name !~ '[[:cntrl:]]'),
 default_locale text not null check (default_locale in ('it','en')),
 state text not null default 'draft' check (state = 'draft'),
 created_at timestamptz not null default pg_catalog.now(),
 unique (workspace_id,request_id),
 unique (workspace_id,id)
);
create index if not exists sitovela_websites_workspace_created_idx on public.sitovela_websites(workspace_id,created_at,id);
alter table public.sitovela_workspaces enable row level security;
alter table public.sitovela_websites enable row level security;
revoke all on public.sitovela_workspaces,public.sitovela_websites from public,anon,authenticated,service_role;
grant select on public.sitovela_workspaces,public.sitovela_websites to authenticated;
-- Owner-only read policies. No direct insert/update/delete permissions or policies.
drop policy if exists sitovela_workspace_owner_read on public.sitovela_workspaces;
create policy sitovela_workspace_owner_read on public.sitovela_workspaces for select to authenticated using (owner_user_id=(select auth.uid()));
drop policy if exists sitovela_website_owner_read on public.sitovela_websites;
create policy sitovela_website_owner_read on public.sitovela_websites for select to authenticated using (
 exists (select 1 from public.sitovela_workspaces w where w.id=workspace_id and w.owner_user_id=(select auth.uid()))
);
-- Narrow, explicit write RPCs derive ownership from Auth, never from client metadata.
-- Definer rights are necessary for atomic creation with no table write grants.
create or replace function public.sitovela_create_workspace(p_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare caller uuid:=auth.uid(); workspace uuid; clean_name text:=pg_catalog.btrim(p_name);
begin
 if caller is null or not exists(select 1 from auth.users u where u.id=caller and u.email_confirmed_at is not null and u.email is not null and u.email<>'') then
  raise exception 'verified identity required' using errcode='42501';
 end if;
 if clean_name is null or pg_catalog.char_length(clean_name) not between 1 and 120 or clean_name ~ '[[:cntrl:]]' then
  raise exception 'invalid workspace name' using errcode='22023';
 end if;
 -- UNIQUE(owner_user_id) serializes simultaneous first requests; repeat returns the same workspace.
 insert into public.sitovela_workspaces(owner_user_id,name) values(caller,clean_name)
 on conflict(owner_user_id) do nothing returning id into workspace;
 if workspace is null then select w.id into workspace from public.sitovela_workspaces w where w.owner_user_id=caller; end if;
 return workspace;
end;
$$;
create or replace function public.sitovela_create_website(p_workspace_id uuid,p_request_id uuid,p_name text,p_locale text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare caller uuid:=auth.uid(); locked_workspace uuid; existing public.sitovela_websites%rowtype; site uuid; clean_name text:=pg_catalog.btrim(p_name);
begin
 if caller is null or not exists(select 1 from auth.users u where u.id=caller and u.email_confirmed_at is not null and u.email is not null and u.email<>'') then
  raise exception 'verified identity required' using errcode='42501';
 end if;
 if p_request_id is null or clean_name is null or pg_catalog.char_length(clean_name) not between 1 and 120 or clean_name ~ '[[:cntrl:]]' or p_locale is null or p_locale not in ('it','en') then
  raise exception 'invalid website details' using errcode='22023';
 end if;
 -- Check and lock ONLY caller-owned workspace. Missing/foreign IDs give the same response.
 select w.id into locked_workspace from public.sitovela_workspaces w where w.id=p_workspace_id and w.owner_user_id=caller for update;
 if locked_workspace is null then raise exception 'workspace unavailable' using errcode='42501'; end if;
 select * into existing from public.sitovela_websites s where s.workspace_id=locked_workspace and s.request_id=p_request_id;
 if found then
  if existing.name is distinct from clean_name or existing.default_locale is distinct from p_locale then raise exception 'request conflict' using errcode='22023'; end if;
  return existing.id;
 end if;
 -- Temporary protected-preview safety cap, NOT a paid plan entitlement.
 if (select pg_catalog.count(*) from public.sitovela_websites s where s.workspace_id=locked_workspace)>=3 then
  raise exception 'preview draft limit' using errcode='23514';
 end if;
 insert into public.sitovela_websites(workspace_id,request_id,name,default_locale) values(locked_workspace,p_request_id,clean_name,p_locale) returning id into site;
 return site;
end;
$$;
revoke all on function public.sitovela_create_workspace(text),public.sitovela_create_website(uuid,uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_create_workspace(text),public.sitovela_create_website(uuid,uuid,text,text) to authenticated;
commit;
