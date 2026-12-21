-- V0.53–V0.60: append-only founder QA evidence, scoped to a release and build.
-- Additive transaction; no customer data changes and no commercial-launch switch.
begin;
create table if not exists sitovela_private.qa_cases(
 id text primary key check(id~'^[A-Z]{3,5}[0-9]{2}$'),
 category text not null, position integer not null unique check(position between 1 and 100));
insert into sitovela_private.qa_cases(id,category,position) values
 ('DEP01','deployment',1),
 ('DEP02','deployment',2),
 ('DEP03','deployment',3),
 ('DEP04','deployment',4),
 ('PUB01','public',5),
 ('PUB02','public',6),
 ('PUB03','public',7),
 ('PUB04','public',8),
 ('AUTH01','auth',9),
 ('AUTH02','auth',10),
 ('AUTH03','auth',11),
 ('AUTH04','auth',12),
 ('TEN01','tenants',13),
 ('TEN02','tenants',14),
 ('TEN03','tenants',15),
 ('BUILD01','builder',16),
 ('BUILD02','builder',17),
 ('BUILD03','builder',18),
 ('BUILD04','builder',19),
 ('BUILD05','builder',20),
 ('OPS01','operations',21),
 ('OPS02','operations',22),
 ('OPS03','operations',23),
 ('OPS04','operations',24),
 ('OPS05','operations',25),
 ('COM01','commerce',26),
 ('COM02','commerce',27),
 ('COM03','commerce',28),
 ('COM04','commerce',29),
 ('COM05','commerce',30),
 ('COM06','commerce',31),
 ('PAY01','providers',32),
 ('PAY02','providers',33),
 ('DOM01','providers',34),
 ('PRIV01','privacy',35),
 ('PRIV02','privacy',36),
 ('PRIV03','privacy',37),
 ('REV01','review',38),
 ('REV02','review',39),
 ('REV03','review',40),
 ('REV04','review',41)
on conflict(id) do nothing;
create table if not exists sitovela_private.qa_attempts(
 id uuid primary key,
 seq bigint generated always as identity unique,
 release text not null check(release='0.60'),
 build text not null check(build~'^[a-f0-9]{64}$' or build='local-0.60'),
 case_id text not null references sitovela_private.qa_cases(id) on delete restrict,
 scope text not null check(scope in ('local','hosted')),
 outcome text not null check(outcome in ('pass','fail','blocked')),
 evidence text not null check(length(btrim(evidence)) between 5 and 800),
 reviewer uuid not null, expected_id uuid,
 created_at timestamptz not null default clock_timestamp(),
 check(scope<>'hosted' or build<>'local-0.60'));
create index if not exists sv60_attempt_latest on sitovela_private.qa_attempts(build,scope,case_id,seq desc);
alter table sitovela_private.qa_cases enable row level security;
alter table sitovela_private.qa_attempts enable row level security;
revoke all on sitovela_private.qa_cases,sitovela_private.qa_attempts from public,anon,authenticated,service_role;
revoke all on sequence sitovela_private.qa_attempts_seq_seq from public,anon,authenticated,service_role;

create or replace function public.sitovela_qa_record(b text,r uuid,c text,s text,o text,e text,x uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=sitovela_private.require_admin(); existing sitovela_private.qa_attempts%rowtype; last_id uuid;
begin
 if r is null or b is null or not (b~'^[a-f0-9]{64}$' or b='local-0.60')
   or s is null or s not in ('local','hosted') or (s='hosted' and b='local-0.60')
   or o is null or o not in ('pass','fail','blocked') or not exists(select 1 from sitovela_private.qa_cases where id=c)
   or not coalesce(sitovela_private.growth_text(e,800,5),false) then
  raise exception 'invalid evidence' using errcode='22023';
 end if;
 -- Small manual audit queue: serialize evidence writes to make replay, expected-latest and caps atomic.
 perform pg_catalog.pg_advisory_xact_lock(60051);
 select * into existing from sitovela_private.qa_attempts where id=r;
 if found then
  if existing.build=b and existing.case_id=c and existing.scope=s and existing.outcome=o and existing.evidence=btrim(e)
     and existing.reviewer=u and existing.expected_id is not distinct from x then return r; end if;
  raise exception 'request id conflict' using errcode='40001';
 end if;
 select id into last_id from sitovela_private.qa_attempts where build=b and scope=s and case_id=c order by seq desc limit 1;
 if last_id is distinct from x then raise exception 'latest evidence changed' using errcode='40001'; end if;
 if (select count(*) from sitovela_private.qa_attempts)>=20000 or (select count(*) from sitovela_private.qa_attempts where build=b)>=2000 then
  raise exception 'evidence cap' using errcode='23514';
 end if;
 insert into sitovela_private.qa_attempts(id,release,build,case_id,scope,outcome,evidence,reviewer,expected_id)
 values(r,'0.60',b,c,s,o,btrim(e),u,x);
 return r;
end;$$;

create or replace function public.sitovela_qa_read(b text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=sitovela_private.require_admin(); output jsonb;
begin
 if b is null or not (b~'^[a-f0-9]{64}$' or b='local-0.60') then raise exception 'invalid build' using errcode='22023';end if;
 select jsonb_build_object(
 'build',b,'release','0.60','case_count',(select count(*) from sitovela_private.qa_cases),
 'latest',coalesce((select jsonb_agg(to_jsonb(t)-'seq' order by t.scope,t.case_id) from
 (select distinct on (scope,case_id) id,case_id,scope,outcome,evidence,created_at,reviewer,seq from sitovela_private.qa_attempts where build=b order by scope,case_id,seq desc)t),'[]'),
 'history',coalesce((select jsonb_agg(to_jsonb(t)-'seq' order by t.seq desc) from
 (select id,case_id,scope,outcome,evidence,created_at,reviewer,seq from sitovela_private.qa_attempts where build=b order by seq desc limit 60)t),'[]'),
 'builds',coalesce((select jsonb_agg(to_jsonb(t)-'seq' order by t.seq desc) from
 (select build,count(*) attempts,max(created_at) latest_at,max(seq) seq from sitovela_private.qa_attempts group by build order by max(seq) desc limit 20)t),'[]'),
 'external_checks',(select count(*) from sitovela_private.release_checks where state='recorded'),
 'blocking_feedback',(select count(*) from sitovela_private.pilot_feedback where severity='blocking' and state in ('new','reviewing')),
 'open_privacy',(select count(*) from sitovela_private.privacy_requests where state in ('submitted','reviewing','action_required')),
 'guards',jsonb_build_object(
  'catalogue',(select count(*)=41 from sitovela_private.qa_cases),
  'tables_locked',coalesce((select bool_and(c.relrowsecurity and not pg_catalog.has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
  and not pg_catalog.has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not pg_catalog.has_table_privilege('service_role',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')) from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='sitovela_private' and c.relkind='r'),false),
  'qa_rpcs_scoped',(select count(*)=2 and coalesce(bool_and(p.prosecdef and p.proconfig @> array['search_path=""']::text[] and pg_catalog.has_function_privilege('authenticated',p.oid,'EXECUTE') and not pg_catalog.has_function_privilege('anon',p.oid,'EXECUTE') and not pg_catalog.has_function_privilege('service_role',p.oid,'EXECUTE')),false) from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('sitovela_qa_read','sitovela_qa_record')),
  'prior_guards',exists(select 1 from pg_catalog.pg_trigger where tgname='sitovela_growth_plan_guard' and not tgisinternal and tgenabled<>'D') and exists(select 1 from pg_catalog.pg_indexes where schemaname='sitovela_private' and indexname='sv52_privacy_open_idx')
 )) into output;
 return output;
end;$$;
revoke all on function public.sitovela_qa_read(text),public.sitovela_qa_record(text,uuid,text,text,text,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_qa_read(text),public.sitovela_qa_record(text,uuid,text,text,text,text,uuid) to authenticated;
commit;
