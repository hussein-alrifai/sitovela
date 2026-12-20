-- V0.12: founder-only operational console. Requires V0.11. V0.08 leads are optional.
begin;
create table if not exists sitovela_private.admin_audit (
 id uuid primary key default pg_catalog.gen_random_uuid(),
 actor_id uuid not null,
 event text not null check(event in ('read','plan_changed','lead_status_changed')),
 scope text not null check(scope in ('overview','customers','workspaces','websites','leads','audit')),
 target_id uuid,
 before_state text,
 after_state text,
 reason text check(reason is null or (char_length(reason) between 5 and 160 and reason !~ '[[:cntrl:]]')),
 created_at timestamptz not null default now(),
 check((event='read' and target_id is null and before_state is null and after_state is null and reason is null) or
 (event='plan_changed' and scope='workspaces' and target_id is not null and before_state in ('essential','professional','business') and after_state in ('essential','professional','business') and reason is not null) or
 (event='lead_status_changed' and scope='leads' and target_id is not null and before_state in ('new','contacted','quoted','closed') and after_state in ('new','contacted','quoted','closed') and reason is not null))
);
create index if not exists sitovela_admin_audit_created_idx on sitovela_private.admin_audit(created_at desc,id desc);
alter table sitovela_private.admin_audit enable row level security;
revoke all on sitovela_private.admin_audit from public,anon,authenticated,service_role;

-- This gate discloses only the caller's own eligibility, never other users or tenant information.
create or replace function public.sitovela_admin_gate() returns text
language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from sitovela_private.platform_roles r where r.user_id=sitovela_private.verified_caller() and r.role='super_admin') then return 'denied';end if;
 if not sitovela_private.aal2() then return 'step_up';end if;return 'allowed';
end;$$;
-- Every sensitive RPC independently checks identity and live role; role revocation waits for the current transaction.
create or replace function sitovela_private.require_admin() returns uuid
language plpgsql security definer set search_path='' as $$
declare caller uuid:=sitovela_private.verified_caller(); found_id uuid;
begin
 if caller is null or not sitovela_private.aal2() then raise exception 'admin unavailable' using errcode='42501';end if;
 select r.user_id into found_id from sitovela_private.platform_roles r where r.user_id=caller and r.role='super_admin' for share;
 if found_id is null then raise exception 'admin unavailable' using errcode='42501';end if;return found_id;
end;$$;
revoke all on function sitovela_private.require_admin() from public,anon,authenticated,service_role;

-- Explicit projections only. No raw auth metadata, passwords, sessions, invitation hashes or lead fingerprints.
-- Bounded, literal searches. Every successful read is recorded, without search terms or customer contents.
create or replace function public.sitovela_admin_read(p_section text,p_query text,p_page integer,p_anchor timestamptz default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare caller uuid:=sitovela_private.require_admin(); q text:=lower(btrim(p_query)); rows jsonb:='[]'::jsonb; info jsonb:=null; available boolean:=true; has_leads boolean:=to_regclass('public.sitovela_lead_requests') is not null; lead_count bigint; anchor timestamptz:=coalesce(p_anchor,statement_timestamp());
begin
 if p_section is null or p_section not in ('overview','customers','workspaces','websites','leads','audit') or q is null or char_length(q)>120 or q ~ '[[:cntrl:]]' or p_page is null or p_page not between 0 and 400 or anchor>statement_timestamp() then raise exception 'invalid admin request' using errcode='22023';end if;
 if p_section='overview' then
  if has_leads then select count(*) into lead_count from public.sitovela_lead_requests;end if;
  select jsonb_build_object('customers',(select count(*) from auth.users where email is not null and email<>''),'verified_customers',(select count(*) from auth.users where email is not null and email<>'' and email_confirmed_at is not null),
  'workspaces',(select count(*) from public.sitovela_workspaces),'websites',(select count(*) from public.sitovela_websites),'leads',lead_count,
  'essential',(select count(*) from public.sitovela_workspaces where plan_id='essential'),'professional',(select count(*) from public.sitovela_workspaces where plan_id='professional'),'business',(select count(*) from public.sitovela_workspaces where plan_id='business')) into info;
 elsif p_section='customers' then
  select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into rows from (
   select u.id,u.email,(u.email_confirmed_at is not null) as verified,u.created_at,r.role as platform_role,
    (select count(*) from public.sitovela_workspaces w where w.owner_user_id=u.id) as owned_workspaces
   from auth.users u left join sitovela_private.platform_roles r on r.user_id=u.id where u.email is not null and u.email<>'' and
    (q='' or strpos(lower(u.email),q)>0 or strpos(u.id::text,q)>0)
   order by u.created_at desc nulls last,u.id desc limit 26 offset p_page*25
  ) x;
 elsif p_section='workspaces' then
  select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into rows from (
   select w.id,w.name,w.plan_id,w.created_at,u.email as owner_email,
    sitovela_private.seats_used(w.id) as reserved_seats,(select count(*) from public.sitovela_websites s where s.workspace_id=w.id) as drafts
   from public.sitovela_workspaces w join auth.users u on u.id=w.owner_user_id
   where q='' or strpos(lower(w.name),q)>0 or strpos(lower(coalesce(u.email,'')),q)>0 or strpos(w.id::text,q)>0
   order by w.created_at desc,w.id desc limit 26 offset p_page*25
  ) x;
 elsif p_section='websites' then
  select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into rows from (
   select s.id,s.name,s.state,s.default_locale,s.created_at,w.name as workspace_name,w.id as workspace_id
   from public.sitovela_websites s join public.sitovela_workspaces w on w.id=s.workspace_id
   where q='' or strpos(lower(s.name),q)>0 or strpos(lower(w.name),q)>0 or strpos(s.id::text,q)>0
   order by s.created_at desc,s.id desc limit 26 offset p_page*25
  ) x;
 elsif p_section='leads' then
  available:=has_leads;
  if has_leads then
   select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into rows from (
    select reference,kind,locale,name,email,business,phone,message,created_at,status,notification_state
    from public.sitovela_lead_requests
    where q='' or strpos(lower(name),q)>0 or strpos(lower(email),q)>0 or strpos(lower(business),q)>0 or strpos(reference::text,q)>0
    order by created_at desc,reference desc limit 26 offset p_page*25
   ) x;
  end if;
 else
  select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into rows from (
   select a.id,a.actor_id,a.event,a.scope,a.target_id,a.before_state,a.after_state,a.reason,a.created_at
   from sitovela_private.admin_audit a where a.created_at<anchor and (q='' or strpos(a.actor_id::text,q)>0 or strpos(coalesce(a.target_id::text,''),q)>0 or strpos(a.event,q)>0 or strpos(a.scope,q)>0)
   order by a.created_at desc,a.id desc limit 26 offset p_page*25
  ) x;
 end if;
 insert into sitovela_private.admin_audit(actor_id,event,scope,created_at) values(caller,'read',p_section,clock_timestamp());
 return jsonb_build_object('section',p_section,'available',available,'summary',info,'rows',case when jsonb_array_length(rows)>25 then rows-25 else rows end,'more',jsonb_array_length(rows)>25 and p_page<400,'page',p_page,'anchor',anchor);
end;$$;

-- Optimistic expected state protects against stale tabs; the V0.11 trigger still enforces plan limits.
-- No subscription, order, payment or refund is created. Only the pre-launch development entitlement changes.
create or replace function public.sitovela_admin_change_plan(p_workspace_id uuid,p_expected text,p_plan text,p_reason text) returns uuid
language plpgsql security definer set search_path='' as $$
declare caller uuid:=sitovela_private.require_admin(); old_plan text; why text:=btrim(p_reason);
begin
 if p_workspace_id is null or p_expected is null or p_expected not in ('essential','professional','business') or p_plan is null or p_plan not in ('essential','professional','business') or p_plan=p_expected or why is null or char_length(why) not between 5 and 160 or why ~ '[[:cntrl:]]' then raise exception 'invalid plan change' using errcode='22023';end if;
 select plan_id into old_plan from public.sitovela_workspaces where id=p_workspace_id for update;
 if old_plan is null or old_plan<>p_expected then raise exception 'stale workspace' using errcode='40001';end if;
 update public.sitovela_workspaces set plan_id=p_plan where id=p_workspace_id;
 insert into sitovela_private.admin_audit(actor_id,event,scope,target_id,before_state,after_state,reason) values(caller,'plan_changed','workspaces',p_workspace_id,old_plan,p_plan,why);
 return p_workspace_id;
end;$$;
create or replace function public.sitovela_admin_change_lead(p_reference uuid,p_expected text,p_status text,p_reason text) returns uuid
language plpgsql security definer set search_path='' as $$
declare caller uuid:=sitovela_private.require_admin(); old_status text; why text:=btrim(p_reason);
begin
 if to_regclass('public.sitovela_lead_requests') is null then raise exception 'lead intake unavailable' using errcode='55000';end if;
 if p_reference is null or p_expected is null or p_expected not in ('new','contacted','quoted','closed') or p_status is null or p_status not in ('new','contacted','quoted','closed') or p_status=p_expected or why is null or char_length(why) not between 5 and 160 or why ~ '[[:cntrl:]]' then raise exception 'invalid lead change' using errcode='22023';end if;
 select status into old_status from public.sitovela_lead_requests where reference=p_reference for update;
 if old_status is null or old_status<>p_expected then raise exception 'stale lead' using errcode='40001';end if;
 update public.sitovela_lead_requests set status=p_status where reference=p_reference;
 insert into sitovela_private.admin_audit(actor_id,event,scope,target_id,before_state,after_state,reason) values(caller,'lead_status_changed','leads',p_reference,old_status,p_status,why);
 return p_reference;
end;$$;

revoke all on function public.sitovela_admin_gate(),public.sitovela_admin_read(text,text,integer,timestamptz),public.sitovela_admin_change_plan(uuid,text,text,text),public.sitovela_admin_change_lead(uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_admin_gate(),public.sitovela_admin_read(text,text,integer,timestamptz),public.sitovela_admin_change_plan(uuid,text,text,text),public.sitovela_admin_change_lead(uuid,text,text,text) to authenticated;
commit;
