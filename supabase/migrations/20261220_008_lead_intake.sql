-- V0.08: standalone pre-account sales intake. No existing app rows/tables changed.
begin;
create table if not exists public.sitovela_lead_requests (
 request_id uuid primary key,
 reference uuid not null unique,
 fingerprint text not null check(length(fingerprint)=64),
 email_key text not null check(length(email_key)=64),
 kind text not null check(kind in ('contact','demo','quote')),
 locale text not null check(locale in ('it','en')),
 name text not null check(length(name) between 1 and 100),
 email text not null check(length(email) between 3 and 254),
 business text not null default '' check(length(business)<=120),
 phone text not null default '' check(length(phone)<=35),
 message text not null check(length(message) between 10 and 2000),
 estimate jsonb,
 acknowledged_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 status text not null default 'new' check(status in ('new','contacted','quoted','closed')),
 notification_state text not null default 'not_configured' check(notification_state in ('not_configured','pending','accepted','failed'))
);
create index if not exists sitovela_leads_created_idx on public.sitovela_lead_requests(created_at desc);
create index if not exists sitovela_leads_email_idx on public.sitovela_lead_requests(email_key,created_at desc);
alter table public.sitovela_lead_requests enable row level security;
revoke all on public.sitovela_lead_requests from public, anon, authenticated;
grant select,insert,update,delete on public.sitovela_lead_requests to service_role;
-- The API calls only with a server-side service role. No visitor/tenant grants or policies.
create or replace function public.sitovela_submit_lead(
 p_request_id uuid,p_reference uuid,p_fingerprint text,p_email_key text,p_payload jsonb,p_notify boolean
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare existing public.sitovela_lead_requests%rowtype;
begin
 -- Serialize this small pre-launch intake to enforce both limits atomically.
 perform pg_catalog.pg_advisory_xact_lock(81126008);
 select * into existing from public.sitovela_lead_requests where request_id=p_request_id;
 if found then
  if existing.fingerprint <> p_fingerprint then return jsonb_build_object('status','conflict'); end if;
  return jsonb_build_object('status','duplicate','reference',existing.reference,'notify',false);
 end if;
 if (select count(*) from public.sitovela_lead_requests where created_at>now()-interval '1 hour')>=60
 or (select count(*) from public.sitovela_lead_requests where email_key=p_email_key and created_at>now()-interval '15 minutes')>=3 then
  return jsonb_build_object('status','limited');
 end if;
 if p_payload->>'acknowledged' is distinct from 'true' then raise exception 'acknowledgment required';end if;
 insert into public.sitovela_lead_requests(request_id,reference,fingerprint,email_key,kind,locale,name,email,business,phone,message,estimate,notification_state)
 values(p_request_id,p_reference,p_fingerprint,p_email_key,p_payload->>'kind',p_payload->>'locale',p_payload->>'name',p_payload->>'email',p_payload->>'business',p_payload->>'phone',p_payload->>'message',nullif(p_payload->'estimate','null'::jsonb),case when p_notify then 'pending' else 'not_configured' end);
 return jsonb_build_object('status','saved','reference',p_reference,'notify',p_notify);
end;
$$;
revoke all on function public.sitovela_submit_lead(uuid,uuid,text,text,jsonb,boolean) from public, anon, authenticated;
grant execute on function public.sitovela_submit_lead(uuid,uuid,text,text,jsonb,boolean) to service_role;
commit;
