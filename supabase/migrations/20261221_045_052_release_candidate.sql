-- V0.45–V0.52. Additive private-beta / privacy operations, not commercial approval.
begin;
create table if not exists sitovela_private.legal_acknowledgements(
 user_id uuid not null,revision text not null check(length(revision) between 1 and 40),
 locale text not null check(locale in ('it','en')),accepted_at timestamptz not null default now(),primary key(user_id,revision));
-- Subject ID intentionally has no Auth FK: queue survives a verified manual Auth deletion.
create table if not exists sitovela_private.privacy_requests(
 id uuid primary key default gen_random_uuid(),user_id uuid not null,
 kind text not null check(kind in ('access','rectification','erasure','restriction','portability','objection','other')),
 state text not null default 'submitted' check(state in ('submitted','reviewing','action_required','completed','declined','cancelled')),
 detail text not null check(length(detail)<=1200),response text not null default '' check(length(response)<=1200),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create unique index if not exists sv52_privacy_open_idx on sitovela_private.privacy_requests(user_id,kind) where state in ('submitted','reviewing','action_required');
create index if not exists sv52_privacy_queue_idx on sitovela_private.privacy_requests(state,created_at);
create table if not exists sitovela_private.pilot_invites(
 id uuid primary key default gen_random_uuid(),email text not null unique check(email=lower(btrim(email)) and length(email) between 3 and 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
 state text not null default 'invited' check(state in ('invited','active','revoked')),
 user_id uuid,expires_at timestamptz not null,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 check(state<>'active' or user_id is not null));
create unique index if not exists sv52_active_pilot_user_idx on sitovela_private.pilot_invites(user_id) where state='active';
create table if not exists sitovela_private.pilot_feedback(
 id uuid primary key default gen_random_uuid(),user_id uuid not null,
 category text not null check(category in ('builder','booking','commerce','accessibility','performance','account','other')),
 severity text not null check(severity in ('minor','normal','blocking')),
 title text not null check(length(title) between 3 and 120),detail text not null check(length(detail) between 1 and 2000),
 state text not null default 'new' check(state in ('new','reviewing','resolved','declined')),
 response text not null default '' check(length(response)<=1200),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create index if not exists sv52_feedback_user_idx on sitovela_private.pilot_feedback(user_id,created_at desc);
create table if not exists sitovela_private.release_checks(
 key text primary key check(key in ('legal','privacy','security','accessibility','performance','backup','hosting','payments','pilot','tax')),
 state text not null default 'pending' check(state in ('pending','recorded','blocked')),
 evidence text not null default '' check(length(evidence)<=500),
 updated_at timestamptz not null default now(),actor uuid);
insert into sitovela_private.release_checks(key) values ('legal'),('privacy'),('security'),('accessibility'),('performance'),('backup'),('hosting'),('payments'),('pilot'),('tax') on conflict(key) do nothing;
create table if not exists sitovela_private.release_audit(
 id uuid primary key default gen_random_uuid(),actor uuid not null,event text not null check(length(event)<=50),target uuid,
 created_at timestamptz not null default now());
create index if not exists sv52_release_audit_idx on sitovela_private.release_audit(created_at desc);
do $$declare t text;begin foreach t in array array['legal_acknowledgements','privacy_requests','pilot_invites','pilot_feedback','release_checks','release_audit'] loop
 execute format('alter table sitovela_private.%I enable row level security',t);
 execute format('revoke all on table sitovela_private.%I from public,anon,authenticated,service_role',t);
end loop;end$$;
create or replace function sitovela_private.release_user(step_up boolean) returns uuid language plpgsql stable security definer set search_path='' as $$
declare u uuid:=sitovela_private.verified_caller();
begin
 if u is null or (step_up and not sitovela_private.aal2()) then raise exception 'verified identity required' using errcode='42501';end if;
 return u;
end;$$;
create or replace function sitovela_private.release_log(u uuid,e text,t uuid) returns void language sql security definer set search_path='' as $$
 insert into sitovela_private.release_audit(actor,event,target) values(u,e,t)
$$;
create or replace function sitovela_private.release_revision() returns text language sql immutable set search_path='' as $$select '2026-12-21-rc1'::text$$;
create or replace function public.sitovela_release_self() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=sitovela_private.release_user(false);mail text;
begin
 select lower(email) into mail from auth.users where id=u;
 return jsonb_build_object(
 'revision',sitovela_private.release_revision(),
 'acknowledgements',coalesce((select jsonb_agg(jsonb_build_object('revision',revision,'locale',locale,'accepted_at',accepted_at) order by accepted_at desc) from sitovela_private.legal_acknowledgements where user_id=u),'[]'),
 'requests',coalesce((select jsonb_agg(to_jsonb(x)-'user_id' order by x.created_at desc) from (select * from sitovela_private.privacy_requests where user_id=u order by created_at desc limit 100)x),'[]'),
 'pilot',coalesce((select jsonb_build_object('state',state,'expires_at',expires_at,'eligible',expires_at>now()) from sitovela_private.pilot_invites where email=mail and (user_id=u or (user_id is null and state='invited'))),'null'),
 'feedback',coalesce((select jsonb_agg(to_jsonb(x)-'user_id' order by x.created_at desc) from (select * from sitovela_private.pilot_feedback where user_id=u order by created_at desc limit 100)x),'[]'),
 'step_up',sitovela_private.aal2(),
 'owned_workspaces',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name)) from public.sitovela_workspaces where owner_user_id=u),'[]'));
end;$$;
create or replace function public.sitovela_release_user_write(op text,v jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=sitovela_private.release_user(op<>'acknowledge');outid uuid;mail text;request_kind text;
begin
 if jsonb_typeof(v) is distinct from 'object' or octet_length(v::text)>12000 then raise exception 'invalid' using errcode='22023';end if;
 -- serialize all new-user actions for rate limits and single active pilot membership
 perform pg_advisory_xact_lock(hashtextextended(u::text,52));
 if op='acknowledge' then
  if v->>'revision' is distinct from sitovela_private.release_revision() or not coalesce(v->>'locale' in ('it','en'),false) or v->'accepted' is distinct from 'true'::jsonb then raise exception 'invalid acknowledgement' using errcode='22023';end if;
  insert into sitovela_private.legal_acknowledgements(user_id,revision,locale) values(u,sitovela_private.release_revision(),v->>'locale') on conflict(user_id,revision) do nothing;
  return u;
 elsif op='request' then
  request_kind:=v->>'kind';
  if not coalesce(request_kind in ('access','rectification','erasure','restriction','portability','objection','other'),false) or not sitovela_private.growth_text(v->>'detail',1200,0) or (request_kind='erasure' and v->'confirm' is distinct from 'true'::jsonb) then raise exception 'invalid request' using errcode='22023';end if;
  select id into outid from sitovela_private.privacy_requests where user_id=u and kind=request_kind and state in ('submitted','reviewing','action_required');
  if outid is not null then return outid;end if;
  if (select count(*) from sitovela_private.privacy_requests where user_id=u and created_at>now()-interval '1 day')>=10 then raise exception 'daily limit' using errcode='23514';end if;
  insert into sitovela_private.privacy_requests(user_id,kind,detail) values(u,request_kind,v->>'detail') returning id into outid;
 elsif op='cancel_request' then
  update sitovela_private.privacy_requests set state='cancelled',updated_at=now() where id=(v->>'id')::uuid and user_id=u and state in ('submitted','action_required') returning id into outid;
 elsif op='join_pilot' then
  if not exists(select 1 from sitovela_private.legal_acknowledgements where user_id=u and revision=sitovela_private.release_revision()) then raise exception 'acknowledge terms' using errcode='42501';end if;
  select lower(email) into mail from auth.users where id=u;
  update sitovela_private.pilot_invites set user_id=u,state='active',updated_at=now() where email=mail and state='invited' and expires_at>now() and user_id is null returning id into outid;
  if outid is null then select id into outid from sitovela_private.pilot_invites where email=mail and user_id=u and state='active' and expires_at>now();end if;
 elsif op='feedback' then
  select lower(email) into mail from auth.users where id=u;
  if not exists(select 1 from sitovela_private.pilot_invites where user_id=u and email=mail and state='active' and expires_at>now()) or not exists(select 1 from sitovela_private.legal_acknowledgements where user_id=u and revision=sitovela_private.release_revision()) then raise exception 'pilot required' using errcode='42501';end if;
  if not sitovela_private.growth_text(v->>'title',120,3) or not sitovela_private.growth_text(v->>'detail',2000,1) then raise exception 'invalid feedback' using errcode='22023';end if;
  if (select count(*) from sitovela_private.pilot_feedback where user_id=u)>=100 then raise exception 'feedback limit' using errcode='23514';end if;
  insert into sitovela_private.pilot_feedback(user_id,category,severity,title,detail) values(u,v->>'category',v->>'severity',v->>'title',v->>'detail') returning id into outid;
 else raise exception 'invalid operation' using errcode='22023';end if;
 if outid is null then raise exception 'unavailable or stale' using errcode='42501';end if;
 perform sitovela_private.release_log(u,op,outid);
 return outid;
end;$$;
-- Account export deliberately limited to the caller, no tokens, passwords or team member emails.
create or replace function public.sitovela_release_export() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=sitovela_private.release_user(true);r jsonb;
begin
 select jsonb_build_object('format','sitovela-account-v1','generated_at',now(),'account',jsonb_build_object('id',a.id,'email',a.email,'confirmed_at',a.email_confirmed_at,'created_at',a.created_at),
 'workspaces',coalesce((select jsonb_agg(jsonb_build_object('id',w.id,'name',w.name,'role',case when w.owner_user_id=u then 'owner' else m.role end,'plan',w.plan_id)) from public.sitovela_workspaces w left join public.sitovela_memberships m on m.workspace_id=w.id and m.user_id=u where w.owner_user_id=u or m.user_id=u),'[]'),
 'acknowledgements',coalesce((select jsonb_agg(to_jsonb(x)-'user_id') from sitovela_private.legal_acknowledgements x where user_id=u),'[]'),
 'privacy_requests',coalesce((select jsonb_agg(to_jsonb(x)-'user_id') from sitovela_private.privacy_requests x where user_id=u),'[]'),
 'pilot_feedback',coalesce((select jsonb_agg(to_jsonb(x)-'user_id') from sitovela_private.pilot_feedback x where user_id=u),'[]'),
 'pilot',coalesce((select jsonb_agg(jsonb_build_object('state',state,'expires_at',expires_at,'created_at',created_at)) from sitovela_private.pilot_invites where user_id=u),'[]'))
 into r from auth.users a where a.id=u;
 perform sitovela_private.release_log(u,'account_export',null);
 return r;
end;$$;
-- Owner-only workspace content portability (current drafts, published snapshot and media metadata).
-- Not a full DB backup/CRM export; binary media must be downloaded separately.
create or replace function public.sitovela_release_site_export(w uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=sitovela_private.release_user(true);r jsonb;
begin
 if not exists(select 1 from public.sitovela_workspaces where id=w and owner_user_id=u) then raise exception 'denied' using errcode='42501';end if;
 select jsonb_build_object('format','sitovela-site-content-v1','generated_at',now(),'workspace',jsonb_build_object('id',id,'name',name),
 'sites',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'locale',s.default_locale,'draft',d.document,'published',ver.document,'media',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'name',m.name,'bytes',m.bytes,'width',m.width,'height',m.height)) from sitovela_private.site_media m where m.website_id=s.id and m.workspace_id=w),'[]'))) from public.sitovela_websites s left join sitovela_private.site_documents d on d.website_id=s.id left join sitovela_private.site_publications p on p.website_id=s.id left join sitovela_private.site_versions ver on ver.website_id=s.id and ver.id=p.version_id where s.workspace_id=w),'[]'))
 into r from public.sitovela_workspaces where id=w and owner_user_id=u;
 if r is null then raise exception 'denied' using errcode='42501';end if;
 perform sitovela_private.release_log(u,'site_export',w);return r;
end;$$;
create or replace function public.sitovela_release_admin_read() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=sitovela_private.require_admin();
begin
 perform sitovela_private.release_log(u,'admin_read',null);
 return jsonb_build_object(
 'requests',coalesce((select jsonb_agg(to_jsonb(x)) from (select r.*,a.email,(select count(*) from public.sitovela_workspaces where owner_user_id=r.user_id) owned_workspaces,(select count(*) from public.sitovela_memberships where user_id=r.user_id) memberships,(a.id is not null) auth_present from sitovela_private.privacy_requests r left join auth.users a on a.id=r.user_id order by (r.state in ('submitted','reviewing','action_required')) desc,r.created_at asc limit 200)x),'[]'),
 'invites',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from sitovela_private.pilot_invites order by updated_at desc limit 250)x),'[]'),
 'feedback',coalesce((select jsonb_agg(to_jsonb(x)) from (select f.*,a.email from sitovela_private.pilot_feedback f left join auth.users a on a.id=f.user_id order by (f.state in ('new','reviewing')) desc,(f.severity='blocking') desc,f.created_at asc limit 200)x),'[]'),
 'checks',coalesce((select jsonb_agg(to_jsonb(x)-'actor' order by x.key) from sitovela_private.release_checks x),'[]'),
 'open_requests',(select count(*) from sitovela_private.privacy_requests where state in ('submitted','reviewing','action_required')),
 'open_feedback',(select count(*) from sitovela_private.pilot_feedback where state in ('new','reviewing')),
 'blocking_feedback',(select count(*) from sitovela_private.pilot_feedback where state in ('new','reviewing') and severity='blocking'),
 'audit',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (select * from sitovela_private.release_audit order by created_at desc limit 30)x),'[]'));
end;$$;
create or replace function public.sitovela_release_admin_write(op text,v jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=sitovela_private.require_admin();outid uuid;old record;n text;mail text;target uuid;
begin
 if jsonb_typeof(v) is distinct from 'object' or octet_length(v::text)>12000 then raise exception 'invalid' using errcode='22023';end if;
 if op='invite' then
  mail:=lower(btrim(v->>'email'));perform pg_advisory_xact_lock(52001);
  if not sitovela_private.growth_text(mail,254,3) or mail !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or not coalesce((v->>'days')::integer between 1 and 30,false) then raise exception 'invalid invitation' using errcode='22023';end if;
  if (select count(*) from sitovela_private.pilot_invites)>=250 and not exists(select 1 from sitovela_private.pilot_invites where email=mail) then raise exception 'pilot cap' using errcode='23514';end if;
  insert into sitovela_private.pilot_invites(email,expires_at) values(mail,now()+make_interval(days=>(v->>'days')::integer)) on conflict(email) do update set expires_at=excluded.expires_at,updated_at=now(),state='invited',user_id=null where pilot_invites.state='revoked' or (pilot_invites.state='invited' and pilot_invites.expires_at<=now()) returning id into outid;
 elsif op='revoke_invite' then
  update sitovela_private.pilot_invites set state='revoked',updated_at=now() where id=(v->>'id')::uuid and state<>'revoked' returning id into outid;
 elsif op='privacy_state' then
  target:=(v->>'id')::uuid;n:=v->>'next';
  select * into old from sitovela_private.privacy_requests where id=target for update;
  if not found or old.state is distinct from v->>'expected' or not coalesce((old.state='submitted' and n='reviewing') or (old.state='reviewing' and n in ('action_required','completed','declined')) or (old.state='action_required' and n='reviewing'),false) then raise exception 'stale transition' using errcode='40001';end if;
  if not sitovela_private.growth_text(v->>'response',1200,3) then raise exception 'response required' using errcode='22023';end if;
  if old.kind='erasure' and n='completed' and exists(select 1 from auth.users where id=old.user_id) then raise exception 'Auth identity still present' using errcode='23514';end if;
  -- Completion records a manually verified outcome, not a destructive action.
  update sitovela_private.privacy_requests set state=n,response=v->>'response',updated_at=now() where id=target returning id into outid;
 elsif op='feedback_state' then
  target:=(v->>'id')::uuid;n:=v->>'next';
  select * into old from sitovela_private.pilot_feedback where id=target for update;
  if not found or old.state is distinct from v->>'expected' or not coalesce((old.state='new' and n='reviewing') or (old.state='reviewing' and n in ('resolved','declined')) or (old.state in ('resolved','declined') and n='reviewing'),false) then raise exception 'stale transition' using errcode='40001';end if;
  if not sitovela_private.growth_text(v->>'response',1200,3) then raise exception 'response required' using errcode='22023';end if;
  update sitovela_private.pilot_feedback set state=n,response=v->>'response',updated_at=now() where id=target returning id into outid;
 elsif op='check' then
  if not coalesce(v->>'state' in ('pending','recorded','blocked'),false) or not sitovela_private.growth_text(v->>'evidence',500,case when v->>'state'='pending' then 0 else 3 end) then raise exception 'invalid evidence' using errcode='22023';end if;
  update sitovela_private.release_checks set state=v->>'state',evidence=v->>'evidence',actor=u,updated_at=now() where key=v->>'key' returning u into outid;
 else raise exception 'invalid operation' using errcode='22023';end if;
 if outid is null then raise exception 'unavailable or stale' using errcode='40001';end if;
 perform sitovela_private.release_log(u,case when op='check' then 'check:'||(v->>'key') else op end,case when op='check' then null else outid end);
 return outid;
end;$$;
revoke all on function sitovela_private.release_user(boolean),sitovela_private.release_log(uuid,text,uuid),sitovela_private.release_revision() from public,anon,authenticated,service_role;
revoke all on function public.sitovela_release_self(),public.sitovela_release_user_write(text,jsonb),public.sitovela_release_export(),public.sitovela_release_site_export(uuid),public.sitovela_release_admin_read(),public.sitovela_release_admin_write(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_release_self(),public.sitovela_release_user_write(text,jsonb),public.sitovela_release_export(),public.sitovela_release_site_export(uuid),public.sitovela_release_admin_read(),public.sitovela_release_admin_write(text,jsonb) to authenticated;
commit;
