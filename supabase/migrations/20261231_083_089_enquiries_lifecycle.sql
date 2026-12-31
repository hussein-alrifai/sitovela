begin;
-- Explicitly opted-in test-only enquiry inbox. No email sending or commercial activation.
create table if not exists sitovela_private.enquiry_settings(
 website_id uuid primary key,workspace_id uuid not null,
 enabled boolean not null default false,
 foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict
);
create table if not exists sitovela_private.enquiries(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null,website_id uuid not null,request_id uuid not null,
 alias text not null check(alias ~ '^[A-Za-z0-9 _-]{1,60}$'),
 email text not null check(length(email)<=120 and email ~ '^[A-Za-z0-9._+-]+@example[.]com$'),
 message text not null check(length(message) between 1 and 600 and message !~ '[[:cntrl:]]'),
 state text not null default 'new' check(state in ('new','converted','archived')),
 contact_id uuid,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(website_id,request_id),
 foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict,
 foreign key(workspace_id,contact_id) references sitovela_private.crm_contacts(workspace_id,id) on delete restrict,
 check((state='converted')=(contact_id is not null))
);
create index if not exists sitovela_enquiry_workspace_created_idx on sitovela_private.enquiries(workspace_id,created_at desc);
alter table sitovela_private.enquiry_settings enable row level security;
alter table sitovela_private.enquiries enable row level security;
revoke all on sitovela_private.enquiry_settings,sitovela_private.enquiries from public,anon,authenticated,service_role;

create or replace function public.sitovela_enquiry_enabled(s uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from sitovela_private.enquiry_settings e join sitovela_private.site_publications p on p.website_id=e.website_id where e.website_id=s and e.enabled and p.version_id is not null)
$$;
create or replace function public.sitovela_enquiry_read(w uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform sitovela_private.business_gate(w,'crm',false);
 return jsonb_build_object('settings',coalesce((select jsonb_agg(jsonb_build_object('website_id',website_id,'enabled',enabled)) from sitovela_private.enquiry_settings where workspace_id=w),'[]'::jsonb),
 'records',coalesce((select jsonb_agg(to_jsonb(x)-'workspace_id'-'request_id' order by x.created_at desc) from (select * from sitovela_private.enquiries where workspace_id=w order by created_at desc limit 500)x),'[]'::jsonb));
end;$$;
create or replace function public.sitovela_enquiry_setting(w uuid,s uuid,onoff boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
 perform sitovela_private.business_gate(w,'crm',true);
 if onoff is null or not exists(select 1 from public.sitovela_websites where workspace_id=w and id=s) then raise exception 'denied' using errcode='42501';end if;
 insert into sitovela_private.enquiry_settings(website_id,workspace_id,enabled) values(s,w,onoff) on conflict(website_id) do update set enabled=excluded.enabled;
 return true;
end;$$;
create or replace function public.sitovela_enquiry_submit(s uuid,r uuid,a text,e text,m text) returns uuid language plpgsql security definer set search_path='' as $$
declare w uuid;out_id uuid;
begin
 select workspace_id into w from sitovela_private.enquiry_settings where website_id=s and enabled;
 if w is null then raise exception 'denied' using errcode='42501';end if;
 perform 1 from public.sitovela_workspaces where id=w for update;
 if not public.sitovela_enquiry_enabled(s) then raise exception 'denied' using errcode='42501';end if;
 select id into out_id from sitovela_private.enquiries where website_id=s and request_id=r and alias=a and email=e and message=m;
 if out_id is not null then return out_id;end if;
 if a is null or e is null or m is null or a !~ '^[A-Za-z0-9 _-]{1,60}$' or length(e)>120 or e !~ '^[A-Za-z0-9._+-]+@example[.]com$' or length(m) not between 1 and 600 or m ~ '[[:cntrl:]]' then raise exception 'invalid' using errcode='22023';end if;
 if (select count(*) from sitovela_private.enquiries where workspace_id=w)>=500 or (select count(*) from sitovela_private.enquiries where workspace_id=w and created_at>now()-interval '1 hour')>=20 then raise exception 'limit' using errcode='23514';end if;
 insert into sitovela_private.enquiries(workspace_id,website_id,request_id,alias,email,message) values(w,s,r,a,e,m) returning id into out_id;
 return out_id;
end;$$;
create or replace function public.sitovela_enquiry_resolve(w uuid,i uuid,next_state text) returns uuid language plpgsql security definer set search_path='' as $$
declare q sitovela_private.enquiries%rowtype;c uuid;
begin
 perform sitovela_private.business_gate(w,'crm',true);
 select * into q from sitovela_private.enquiries where workspace_id=w and id=i for update;
 if not found then raise exception 'denied' using errcode='42501';end if;
 if next_state not in ('converted','archived') or next_state is null then raise exception 'invalid' using errcode='22023';end if;
 if q.state=next_state then return q.id;end if;
 if q.state<>'new' then raise exception 'already resolved' using errcode='23514';end if;
 if next_state='converted' then
  if (select count(*) from sitovela_private.crm_contacts where workspace_id=w)>=500 then raise exception 'contact limit' using errcode='23514';end if;
  insert into sitovela_private.crm_contacts(workspace_id,name,email,notes,state) values(w,q.alias,q.email,q.message,'lead') returning id into c;
 end if;
 update sitovela_private.enquiries set state=next_state,contact_id=c,updated_at=now() where id=q.id;
 return q.id;
end;$$;
revoke all on function public.sitovela_enquiry_enabled(uuid),public.sitovela_enquiry_read(uuid),public.sitovela_enquiry_setting(uuid,uuid,boolean),public.sitovela_enquiry_submit(uuid,uuid,text,text,text),public.sitovela_enquiry_resolve(uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_enquiry_enabled(uuid) to anon,authenticated,service_role;
grant execute on function public.sitovela_enquiry_read(uuid),public.sitovela_enquiry_setting(uuid,uuid,boolean),public.sitovela_enquiry_resolve(uuid,uuid,text) to authenticated;
grant execute on function public.sitovela_enquiry_submit(uuid,uuid,text,text,text) to service_role;
-- V0.89: accepted event IDs cannot be re-applied after the automation switch changes.
create or replace function public.sitovela_sandbox_observe(w uuid,r uuid,e text,et text,ts bigint,c text,s text,st text,p_plan text,p_period text,p_end timestamptz,p_cancel boolean,p_auto boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.sitovela_workspaces where id=w for update;
 if exists(select 1 from sitovela_private.billing_events where event_id=e) then return true;end if;
 return public.sitovela_sandbox_billing_apply(w,r,e,et,ts,c,s,st,p_plan,p_period,p_end,p_cancel,p_auto);
end;$$;
revoke all on function public.sitovela_sandbox_observe(uuid,uuid,text,text,bigint,text,text,text,text,text,timestamptz,boolean,boolean) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_sandbox_observe(uuid,uuid,text,text,bigint,text,text,text,text,text,timestamptz,boolean,boolean) to service_role;
commit;
