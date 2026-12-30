begin;
-- Opt-in sandbox lifecycle only. Existing manual plans and ledger entries are not modified by migration.
create table if not exists sitovela_private.sandbox_entitlements (
 workspace_id uuid primary key references public.sitovela_workspaces(id) on delete restrict,
 baseline_plan text not null check(baseline_plan in ('essential','professional','business')),
 applied_plan text not null check(applied_plan in ('essential','professional','business')),
 state text not null default 'waiting' check(state in ('waiting','active','grace','restored','blocked','manual_conflict')),
 period_end timestamptz, cancel_at_end boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table sitovela_private.sandbox_entitlements enable row level security;
revoke all on sitovela_private.sandbox_entitlements from public,anon,authenticated,service_role;
create table if not exists sitovela_private.sandbox_entitlement_history (
 id bigint generated always as identity primary key,
 workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 event_id text not null, provider_state text not null, effective_plan text not null, outcome text not null,
 created_at timestamptz not null default now(), unique(workspace_id,event_id)
);
alter table sitovela_private.sandbox_entitlement_history enable row level security;
revoke all on sitovela_private.sandbox_entitlement_history from public,anon,authenticated,service_role;
-- Only an explicitly authorized founder can opt a fictional workspace in. Recover baseline after cancelled/unpaid.
create or replace function public.sitovela_sandbox_enroll(w uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare p text;begin
 perform sitovela_private.require_admin();
 select plan_id into p from public.sitovela_workspaces where id=w for update;
 if p is null then raise exception 'missing workspace' using errcode='22023';end if;
 insert into sitovela_private.sandbox_entitlements(workspace_id,baseline_plan,applied_plan) values(w,p,p) on conflict(workspace_id) do nothing;
 return true;
end;$$;
-- Reuses the existing provider ledger and guards. A blocked downgrade must never roll back the payment record or delete customer data.
create or replace function public.sitovela_sandbox_billing_apply(w uuid,r uuid,e text,et text,ts bigint,c text,s text,st text,p_plan text,p_period text,p_end timestamptz,p_cancel boolean,p_auto boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare b sitovela_private.billing_test%rowtype;a sitovela_private.sandbox_entitlements%rowtype; actual text;target text;result text;ok boolean;
begin
 -- Canceled provider subscriptions cannot be revived by a delayed observation of the same request.
 perform 1 from public.sitovela_workspaces where id=w for update;
 select * into b from sitovela_private.billing_test where workspace_id=w and request_id=r;
 if b.state='cancelled' and b.subscription_id is not null and st<>'cancelled' then return true;end if;
 ok:=public.sitovela_billing_apply(w,r,e,et,ts,c,s,st,p_plan,p_period);if not ok then return false;end if;
 if p_auto is not true then return true;end if;
 select * into b from sitovela_private.billing_test where workspace_id=w and request_id=r;
 -- Only apply the accepted latest event and its exact observed state; duplicate callbacks never overwrite other events.
 if b.last_event_id is distinct from e or b.state is distinct from st then return true;end if;
 select * into a from sitovela_private.sandbox_entitlements where workspace_id=w;
 if not found then return true;end if;
 if exists(select 1 from sitovela_private.sandbox_entitlement_history where workspace_id=w and event_id=e) then return true;end if;
 select plan_id into actual from public.sitovela_workspaces where id=w for update;
 target:=actual; result:=a.state;
 if actual<>a.applied_plan then result:='manual_conflict';
 elsif st='active' and s is not null and c is not null then target:=p_plan;result:='active';
 elsif st='past_due' and a.state in ('active','grace') then result:='grace';
 elsif st in ('cancelled','unpaid','paused') then target:=a.baseline_plan;result:='restored';
 else result:=case when a.state in ('active','grace','blocked','manual_conflict') then a.state else 'waiting' end;
 end if;
 if target<>actual then
  begin update public.sitovela_workspaces set plan_id=target where id=w;actual:=target;
  exception when check_violation then result:='blocked';end;
 end if;
 update sitovela_private.sandbox_entitlements set applied_plan=case when result='manual_conflict' then a.applied_plan else actual end,state=result,period_end=p_end,cancel_at_end=coalesce(p_cancel,false),updated_at=now() where workspace_id=w;
 insert into sitovela_private.sandbox_entitlement_history(workspace_id,event_id,provider_state,effective_plan,outcome) values(w,e,st,actual,result);
 return true;
end;$$;
create or replace function public.sitovela_sandbox_billing_read(w uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare p text;a jsonb;b jsonb;h jsonb;begin
 p:=sitovela_private.business_gate(w,'billing',false);
 select to_jsonb(x)-'workspace_id' into a from sitovela_private.sandbox_entitlements x where workspace_id=w;
 select to_jsonb(x)-'customer_id'-'subscription_id'-'session_id'-'request_id'-'last_event_id'-'workspace_id' into b from sitovela_private.billing_test x where workspace_id=w;
 select coalesce(jsonb_agg(to_jsonb(x)-'workspace_id'-'event_id' order by x.id desc),'[]') into h from (select * from sitovela_private.sandbox_entitlement_history where workspace_id=w order by id desc limit 30) x;
 return jsonb_build_object('module','billing','plan',p,'data',coalesce(b,'{}')||jsonb_build_object('automation',a,'effective_plan',p,'history',h));
end;$$;
create or replace function public.sitovela_sandbox_admin_read() returns jsonb language plpgsql security definer set search_path='' as $$
declare rows jsonb;summary jsonb;begin perform sitovela_private.require_admin();
 select coalesce(jsonb_agg(to_jsonb(t)),'[]') into rows from (select w.id,w.name,w.plan_id,b.plan as subscription_plan,b.period,b.state as provider_state,a.baseline_plan,a.state as automation_state,a.period_end from public.sitovela_workspaces w left join sitovela_private.billing_test b on b.workspace_id=w.id left join sitovela_private.sandbox_entitlements a on a.workspace_id=w.id order by w.created_at desc limit 100) t;
 select jsonb_build_object('active',count(*) filter(where state='active'),'past_due',count(*) filter(where state='past_due'),'monthly_equivalent_cents',coalesce(sum(case when state='active' then (case plan when 'essential' then 1900 when 'professional' then 3900 else 6900 end)*case when period='annual' then 10.0/12 else 1 end else 0 end),0)::integer) into summary from sitovela_private.billing_test;
 return jsonb_build_object('rows',rows,'summary',summary);
end;$$;
revoke all on function public.sitovela_sandbox_enroll(uuid),public.sitovela_sandbox_billing_read(uuid),public.sitovela_sandbox_admin_read(),public.sitovela_sandbox_billing_apply(uuid,uuid,text,text,bigint,text,text,text,text,text,timestamptz,boolean,boolean) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_sandbox_enroll(uuid),public.sitovela_sandbox_billing_read(uuid),public.sitovela_sandbox_admin_read() to authenticated;
grant execute on function public.sitovela_sandbox_billing_apply(uuid,uuid,text,text,bigint,text,text,text,text,text,timestamptz,boolean,boolean) to service_role;
-- A unique, stable, optional alias. Never transfers to another site or exposes an unpublished site.
create table if not exists sitovela_private.site_aliases(
 alias text primary key check(alias ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(alias) between 3 and 48),
 website_id uuid not null unique references public.sitovela_websites(id) on delete restrict,
 created_at timestamptz not null default now());
alter table sitovela_private.site_aliases enable row level security;
revoke all on sitovela_private.site_aliases from public,anon,authenticated,service_role;
create or replace function public.sitovela_site_alias_set(s uuid,a text) returns boolean language plpgsql security definer set search_path='' as $$
declare w uuid;old text;begin
 select workspace_id into w from public.sitovela_websites where id=s;
 if w is null then raise exception 'denied' using errcode='42501';end if;
 perform sitovela_private.business_gate(w,'billing',true);
 if a is null or length(a) not between 3 and 48 or a !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or a in ('admin','account','workspace','support','login','register','api','www','sitovela') then raise exception 'invalid alias' using errcode='22023';end if;
 select alias into old from sitovela_private.site_aliases where website_id=s;
 if old is not null then if old=a then return true;else raise exception 'alias already assigned' using errcode='23514';end if;end if;
 insert into sitovela_private.site_aliases(alias,website_id) values(a,s);
 return true;
end;$$;
create or replace function public.sitovela_site_alias_read(s uuid) returns text language plpgsql security definer set search_path='' as $$
declare w uuid;begin select workspace_id into w from public.sitovela_websites where id=s;perform sitovela_private.business_gate(w,'billing',false);return (select alias from sitovela_private.site_aliases where website_id=s);end;$$;
create or replace function public.sitovela_site_alias_resolve(a text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('site',s.id,'locale',s.default_locale) from sitovela_private.site_aliases x join public.sitovela_websites s on s.id=x.website_id join sitovela_private.site_publications p on p.website_id=s.id and p.version_id is not null where x.alias=a
$$;
revoke all on function public.sitovela_site_alias_set(uuid,text),public.sitovela_site_alias_read(uuid),public.sitovela_site_alias_resolve(text) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_site_alias_set(uuid,text),public.sitovela_site_alias_read(uuid) to authenticated;
grant execute on function public.sitovela_site_alias_resolve(text) to anon,authenticated;
create or replace function public.sitovela_site_alias_list(w uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin perform sitovela_private.business_gate(w,'billing',false);return coalesce((select jsonb_agg(jsonb_build_object('alias',a.alias,'site',a.website_id)) from sitovela_private.site_aliases a join public.sitovela_websites s on s.id=a.website_id where s.workspace_id=w),'[]');end;$$;
revoke all on function public.sitovela_site_alias_list(uuid) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_site_alias_list(uuid) to authenticated;
-- Deliberate founder retry of a terminal-state restoration after resource limits are resolved.
-- Never regrant a paid plan from a stale ledger or overwrite a later manual plan assignment.
create or replace function public.sitovela_sandbox_retry_restore(w uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare a sitovela_private.sandbox_entitlements%rowtype;b sitovela_private.billing_test%rowtype;p text;begin
 perform sitovela_private.require_admin();select plan_id into p from public.sitovela_workspaces where id=w for update;
 select * into a from sitovela_private.sandbox_entitlements where workspace_id=w;
 select * into b from sitovela_private.billing_test where workspace_id=w;
 if a.workspace_id is null or b.state is null or b.state not in ('cancelled','unpaid','paused') or a.state not in ('blocked','manual_conflict') or p is distinct from a.applied_plan and p is distinct from a.baseline_plan then raise exception 'not a terminal restoration' using errcode='40001';end if;
 -- A concurrent provider event is serialized on the same workspace lock. Plan guards remain in force.
 if p<>a.baseline_plan then update public.sitovela_workspaces set plan_id=a.baseline_plan where id=w;end if;
 update sitovela_private.sandbox_entitlements set applied_plan=baseline_plan,state='restored',updated_at=now() where workspace_id=w;
 insert into sitovela_private.sandbox_entitlement_history(workspace_id,event_id,provider_state,effective_plan,outcome) values(w,'operator_'||gen_random_uuid()::text,b.state,a.baseline_plan,'restored');
 return true;
end;$$;
revoke all on function public.sitovela_sandbox_retry_restore(uuid) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_sandbox_retry_restore(uuid) to authenticated;
commit;
