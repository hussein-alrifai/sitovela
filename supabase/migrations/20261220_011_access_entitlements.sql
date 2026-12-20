-- V0.11: scoped team access, invitation acceptance, preview entitlements and platform role foundation.
-- Apply AFTER V0.10. No existing Auth, lead, workspace or website rows deleted.
begin;
create schema if not exists sitovela_private;
revoke all on schema sitovela_private from public,anon,authenticated,service_role;
alter table public.sitovela_workspaces add column if not exists plan_id text not null default 'essential' check(plan_id in ('essential','professional','business'));
create table if not exists public.sitovela_memberships (
 workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 user_id uuid not null references auth.users(id) on delete restrict,
 role text not null check(role in ('business_admin','content_editor','employee','store_manager')),
 created_at timestamptz not null default now(), primary key(workspace_id,user_id)
);
create index if not exists sitovela_memberships_user_idx on public.sitovela_memberships(user_id,workspace_id);
create table if not exists public.sitovela_invitations (
 id uuid primary key default pg_catalog.gen_random_uuid(), workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 email text not null check(email=pg_catalog.lower(pg_catalog.btrim(email)) and pg_catalog.char_length(email) between 3 and 254 and email !~ '[[:cntrl:]]'),
 role text not null check(role in ('business_admin','content_editor','employee','store_manager')),
 token_hash bytea not null unique check(pg_catalog.octet_length(token_hash)=32),
 created_at timestamptz not null default now(), expires_at timestamptz not null default(now()+interval '48 hours'),
 accepted_at timestamptz, revoked_at timestamptz, accepted_by uuid references auth.users(id) on delete restrict,
 check((accepted_at is null)=(accepted_by is null)), check(accepted_at is null or revoked_at is null), check(expires_at>created_at)
);
create unique index if not exists sitovela_invitation_open_email_idx on public.sitovela_invitations(workspace_id,email) where accepted_at is null and revoked_at is null;
create index if not exists sitovela_invitation_workspace_idx on public.sitovela_invitations(workspace_id,expires_at);
create table if not exists sitovela_private.platform_roles (user_id uuid primary key references auth.users(id) on delete restrict,role text not null check(role in ('super_admin','support')),created_at timestamptz not null default now());
alter table public.sitovela_memberships enable row level security;
alter table public.sitovela_invitations enable row level security;
alter table sitovela_private.platform_roles enable row level security;
revoke all on public.sitovela_memberships,public.sitovela_invitations,sitovela_private.platform_roles from public,anon,authenticated,service_role;
-- Private helper functions are not exposed by the Data API. Only the RLS helper is executable by authenticated.
create or replace function sitovela_private.verified_caller() returns uuid language sql stable security definer set search_path='' as $$
 select u.id from auth.users u where u.id=(select auth.uid()) and u.email_confirmed_at is not null and u.email is not null and u.email<>''
$$;
create or replace function sitovela_private.aal2() returns boolean language sql stable set search_path='' as $$ select coalesce((select auth.jwt())->>'aal'='aal2',false) $$;
create or replace function sitovela_private.workspace_role(p_workspace_id uuid) returns text language sql stable security definer set search_path='' as $$
 select case when w.owner_user_id=c.id then 'owner' else m.role end
 from public.sitovela_workspaces w cross join (select sitovela_private.verified_caller() as id) c
 left join public.sitovela_memberships m on m.workspace_id=w.id and m.user_id=c.id
 where w.id=p_workspace_id and c.id is not null and (w.owner_user_id=c.id or m.user_id is not null)
$$;
create or replace function sitovela_private.plan_limits(p_plan text)
returns table(pages integer, site_languages integer,storage_mb integer,team_members integer,booking boolean,commerce boolean,product_limit integer)
language sql immutable set search_path='' as $$
 select v.pages,v.site_languages,v.storage_mb,v.team_members,v.booking,v.commerce,v.product_limit from (values
 ('essential',5,1,500,1,false,false,0),('professional',15,2,2000,3,true,false,0),('business',30,5,5000,5,true,true,100)) as v(id,pages,site_languages,storage_mb,team_members,booking,commerce,product_limit) where v.id=p_plan
$$;
create or replace function sitovela_private.seats_used(p_workspace_id uuid) returns integer language sql stable security definer set search_path='' as $$
 select 1 + (select count(*)::integer from public.sitovela_memberships where workspace_id=p_workspace_id) + (select count(*)::integer from public.sitovela_invitations where workspace_id=p_workspace_id and accepted_at is null and revoked_at is null and expires_at>now())
$$;
create or replace function sitovela_private.role_allowed(p_role text,p_plan text) returns boolean language sql stable set search_path='' as $$
 select coalesce(p_role in ('business_admin','content_editor') or (p_role='employee' and l.booking) or (p_role='store_manager' and l.commerce),false) from sitovela_private.plan_limits(p_plan) l
$$;
-- Prevent changing a test plan to a tier that cannot fit current/pending seats or roles.
create or replace function sitovela_private.check_plan_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.plan_id is distinct from old.plan_id and (sitovela_private.seats_used(old.id)>(select team_members from sitovela_private.plan_limits(new.plan_id)) or exists(select 1 from public.sitovela_memberships m where m.workspace_id=old.id and not sitovela_private.role_allowed(m.role,new.plan_id)) or exists(select 1 from public.sitovela_invitations i where i.workspace_id=old.id and i.accepted_at is null and i.revoked_at is null and i.expires_at>now() and not sitovela_private.role_allowed(i.role,new.plan_id))) then raise exception 'plan does not fit current team' using errcode='23514';end if;
 return new;
end;$$;
drop trigger if exists sitovela_workspace_plan_guard on public.sitovela_workspaces;
create trigger sitovela_workspace_plan_guard before update of plan_id on public.sitovela_workspaces for each row execute function sitovela_private.check_plan_change();
revoke all on all functions in schema sitovela_private from public,anon,authenticated,service_role;
-- No schema usage grant needed for the pre-bound RLS policy expression; grant execute only on scoped helper.
grant execute on function sitovela_private.workspace_role(uuid) to authenticated;
drop policy if exists sitovela_workspace_owner_read on public.sitovela_workspaces;
drop policy if exists sitovela_website_owner_read on public.sitovela_websites;
drop policy if exists sitovela_workspace_member_read on public.sitovela_workspaces;
drop policy if exists sitovela_website_role_read on public.sitovela_websites;
create policy sitovela_workspace_member_read on public.sitovela_workspaces for select to authenticated using(sitovela_private.workspace_role(id) is not null);
create policy sitovela_website_role_read on public.sitovela_websites for select to authenticated using(sitovela_private.workspace_role(workspace_id) in ('owner','business_admin','content_editor'));
-- Owner and verified AAL2 are necessary for the high-risk operations below. Lock before final check.
create or replace function sitovela_private.lock_owner(p_workspace_id uuid) returns text language plpgsql security definer set search_path='' as $$
declare p text; caller uuid:=sitovela_private.verified_caller();
begin
 if caller is null or not sitovela_private.aal2() then raise exception 'step-up required' using errcode='42501';end if;
 select w.plan_id into p from public.sitovela_workspaces w where w.id=p_workspace_id and w.owner_user_id=caller for update;
 if p is null then raise exception 'workspace unavailable' using errcode='42501';end if;return p;
end;$$;
revoke all on function sitovela_private.lock_owner(uuid) from public,anon,authenticated,service_role;
create or replace function public.sitovela_invite_member(p_workspace_id uuid,p_email text,p_role text,p_token text) returns uuid
language plpgsql security definer set search_path='' as $$
declare p text:=sitovela_private.lock_owner(p_workspace_id); e text:=lower(btrim(p_email)); i uuid;
begin
 if e is null or char_length(e) not between 3 and 254 or e !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or e ~ '[[:cntrl:]]' or p_token is null or p_token !~ '^[0-9a-f]{64}$' or p_role is null or p_role not in ('business_admin','content_editor','employee','store_manager') then raise exception 'invalid invitation' using errcode='22023';end if;
 if not sitovela_private.role_allowed(p_role,p) then raise exception 'role unavailable on plan' using errcode='23514';end if;
 if exists(select 1 from public.sitovela_workspaces w join auth.users u on u.id=w.owner_user_id where w.id=p_workspace_id and lower(u.email)=e) or exists(select 1 from public.sitovela_memberships m join auth.users u on u.id=m.user_id where m.workspace_id=p_workspace_id and lower(u.email)=e) then raise exception 'already on team' using errcode='22023';end if;
 update public.sitovela_invitations set revoked_at=now() where workspace_id=p_workspace_id and email=e and accepted_at is null and revoked_at is null and expires_at<=now();
 if exists(select 1 from public.sitovela_invitations where workspace_id=p_workspace_id and email=e and accepted_at is null and revoked_at is null) then raise exception 'invitation already pending' using errcode='22023';end if;
 if sitovela_private.seats_used(p_workspace_id)>=(select team_members from sitovela_private.plan_limits(p)) then raise exception 'seat limit' using errcode='23514';end if;
 insert into public.sitovela_invitations(workspace_id,email,role,token_hash) values(p_workspace_id,e,p_role,sha256(convert_to(p_token,'UTF8'))) returning id into i;return i;
end;$$;
create or replace function public.sitovela_accept_invitation(p_token text) returns uuid language plpgsql security definer set search_path='' as $$
declare caller uuid:=sitovela_private.verified_caller(); e text; i public.sitovela_invitations%rowtype; p text;
begin
 if caller is null or p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'invitation unavailable' using errcode='42501';end if;
 -- Lock user to cap joined workspaces; then lock workspace before invitation (consistent lock order).
 select lower(u.email) into e from auth.users u where u.id=caller for update;
 select * into i from public.sitovela_invitations where token_hash=sha256(convert_to(p_token,'UTF8')) and email=e and accepted_at is null and revoked_at is null and expires_at>now();
 if i.id is null then raise exception 'invitation unavailable' using errcode='42501';end if;
 select plan_id into p from public.sitovela_workspaces where id=i.workspace_id for update;
 select * into i from public.sitovela_invitations where id=i.id and email=e and accepted_at is null and revoked_at is null and expires_at>now() for update;
 if i.id is null or p is null then raise exception 'invitation unavailable' using errcode='42501';end if;
 if exists(select 1 from public.sitovela_workspaces where id=i.workspace_id and owner_user_id=caller) or exists(select 1 from public.sitovela_memberships where workspace_id=i.workspace_id and user_id=caller) then raise exception 'invitation unavailable' using errcode='42501';end if;
 if not sitovela_private.role_allowed(i.role,p) or sitovela_private.seats_used(i.workspace_id)>(select team_members from sitovela_private.plan_limits(p)) or (select count(*) from public.sitovela_memberships where user_id=caller)>=10 then raise exception 'seat or role limit' using errcode='23514';end if;
 insert into public.sitovela_memberships(workspace_id,user_id,role) values(i.workspace_id,caller,i.role);
 update public.sitovela_invitations set accepted_at=now(),accepted_by=caller where id=i.id;
 return i.workspace_id;
end;$$;
create or replace function public.sitovela_manage_member(p_workspace_id uuid,p_user_id uuid,p_role text) returns uuid language plpgsql security definer set search_path='' as $$
declare p text:=sitovela_private.lock_owner(p_workspace_id); changed uuid;
begin
 if p_role='remove' then delete from public.sitovela_memberships where workspace_id=p_workspace_id and user_id=p_user_id returning user_id into changed;
 elsif p_role in ('business_admin','content_editor','employee','store_manager') and sitovela_private.role_allowed(p_role,p) then update public.sitovela_memberships set role=p_role where workspace_id=p_workspace_id and user_id=p_user_id returning user_id into changed;
 else raise exception 'role unavailable' using errcode='23514';end if;
 if changed is null then raise exception 'member unavailable' using errcode='42501';end if;return changed;
end;$$;
create or replace function public.sitovela_revoke_invitation(p_workspace_id uuid,p_invitation_id uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare p text:=sitovela_private.lock_owner(p_workspace_id); changed uuid;
begin
 update public.sitovela_invitations set revoked_at=now() where workspace_id=p_workspace_id and id=p_invitation_id and accepted_at is null and revoked_at is null returning id into changed;
 if changed is null then raise exception 'invitation unavailable' using errcode='42501';end if;return changed;
end;$$;
-- Preserve V0.10 idempotency and preview limit, extending writes only to verified AAL2 business administrators.
create or replace function public.sitovela_create_website(p_workspace_id uuid,p_request_id uuid,p_name text,p_locale text) returns uuid language plpgsql security definer set search_path='' as $$
declare r text; locked_workspace uuid; existing public.sitovela_websites%rowtype; site uuid; clean_name text:=btrim(p_name);
begin
 r:=sitovela_private.workspace_role(p_workspace_id);
 if r is null or not (r='owner' or (r='business_admin' and sitovela_private.aal2())) then raise exception 'workspace unavailable' using errcode='42501';end if;
 if p_request_id is null or clean_name is null or char_length(clean_name) not between 1 and 120 or clean_name ~ '[[:cntrl:]]' or p_locale is null or p_locale not in ('it','en') then raise exception 'invalid website details' using errcode='22023';end if;
 select id into locked_workspace from public.sitovela_workspaces where id=p_workspace_id for update;
 r:=sitovela_private.workspace_role(p_workspace_id);
 if locked_workspace is null or r is null or not (r='owner' or (r='business_admin' and sitovela_private.aal2())) then raise exception 'workspace unavailable' using errcode='42501';end if;
 select * into existing from public.sitovela_websites s where s.workspace_id=locked_workspace and s.request_id=p_request_id;
 if found then if existing.name is distinct from clean_name or existing.default_locale is distinct from p_locale then raise exception 'request conflict' using errcode='22023';end if;return existing.id;end if;
 if (select count(*) from public.sitovela_websites where workspace_id=locked_workspace)>=3 then raise exception 'preview draft limit' using errcode='23514';end if;
 insert into public.sitovela_websites(workspace_id,request_id,name,default_locale) values(locked_workspace,p_request_id,clean_name,p_locale) returning id into site;return site;
end;$$;
-- Scoped snapshot; do not expose invitation hashes, unrelated user records or platform impersonation.
create or replace function public.sitovela_access_snapshot() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare caller uuid:=sitovela_private.verified_caller(); strong boolean:=sitovela_private.aal2(); pr text; rows jsonb;
begin
 if caller is null then raise exception 'verified identity required' using errcode='42501';end if;
 select role into pr from sitovela_private.platform_roles where user_id=caller;
 select coalesce(jsonb_agg(jsonb_build_object('id',w.id,'name',w.name,'created_at',w.created_at,'role',r.role,'plan_id',w.plan_id,
  'limits',to_jsonb(l),'team_used',1+(select count(*) from public.sitovela_memberships m where m.workspace_id=w.id),'pending_count',(select count(*) from public.sitovela_invitations i where i.workspace_id=w.id and i.accepted_at is null and i.revoked_at is null and i.expires_at>now()),
  'can_create',r.role='owner' or (r.role='business_admin' and strong),'can_manage',r.role='owner' and strong,
  'content_access',r.role in ('owner','business_admin','content_editor'),'booking_access',l.booking and r.role in ('owner','business_admin','employee'),'commerce_access',l.commerce and r.role in ('owner','business_admin','store_manager'),
  'websites',case when r.role in ('owner','business_admin','content_editor') then coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'workspace_id',s.workspace_id,'name',s.name,'default_locale',s.default_locale,'state',s.state,'created_at',s.created_at) order by s.created_at,s.id) from public.sitovela_websites s where s.workspace_id=w.id),'[]'::jsonb) else '[]'::jsonb end,
  'members',case when r.role='owner' and strong then coalesce((select jsonb_agg(jsonb_build_object('user_id',m.user_id,'email',u.email,'role',m.role) order by m.created_at,m.user_id) from public.sitovela_memberships m join auth.users u on u.id=m.user_id where m.workspace_id=w.id),'[]'::jsonb) else '[]'::jsonb end,
  'invitations',case when r.role='owner' and strong then coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'email',i.email,'role',i.role,'expires_at',i.expires_at) order by i.created_at,i.id) from public.sitovela_invitations i where i.workspace_id=w.id and i.accepted_at is null and i.revoked_at is null and i.expires_at>now()),'[]'::jsonb) else '[]'::jsonb end
 ) order by (r.role='owner') desc,w.created_at,w.id),'[]'::jsonb) into rows
 from public.sitovela_workspaces w cross join lateral (select sitovela_private.workspace_role(w.id) as role) r cross join lateral sitovela_private.plan_limits(w.plan_id) l where r.role is not null;
 return jsonb_build_object('workspaces',rows,'aal2',strong,'platform_role',pr,'platform_privileged',pr is not null and strong);
end;$$;
revoke all on function public.sitovela_create_workspace(text),public.sitovela_invite_member(uuid,text,text,text),public.sitovela_accept_invitation(text),public.sitovela_manage_member(uuid,uuid,text),public.sitovela_revoke_invitation(uuid,uuid),public.sitovela_access_snapshot(),public.sitovela_create_website(uuid,uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_create_workspace(text),public.sitovela_invite_member(uuid,text,text,text),public.sitovela_accept_invitation(text),public.sitovela_manage_member(uuid,uuid,text),public.sitovela_revoke_invitation(uuid,uuid),public.sitovela_access_snapshot(),public.sitovela_create_website(uuid,uuid,text,text) to authenticated;
commit;
