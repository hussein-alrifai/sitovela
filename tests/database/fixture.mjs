import {PGlite} from "@electric-sql/pglite";
import {readFile} from "node:fs/promises";
const sql=path=>readFile(new URL(path,import.meta.url),"utf8");
export const tenantMigration=()=>sql("../../supabase/migrations/20261220_010_tenant_foundation.sql");
export const accessMigration=()=>sql("../../supabase/migrations/20261220_011_access_entitlements.sql");
export const builderMigration=()=>sql("../../supabase/migrations/20261220_013_022_website_builder.sql");
export const adminMigration=()=>sql("../../supabase/migrations/20261220_012_super_administration.sql");
export const leadMigration=()=>sql("../../supabase/migrations/20261220_008_lead_intake.sql");
export async function makeTestDatabase(){
 const db=new PGlite();await db.waitReady;
 // Minimal local identity/roles fixture, not a hosted Supabase instance.
 await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
 create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]); create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text); alter table storage.objects enable row level security; grant usage on schema storage to anon,authenticated,service_role; grant all on storage.objects to anon,authenticated,service_role; create policy fixture_permissive_storage on storage.objects for all to anon,authenticated using(true) with check(true);
 create schema auth; create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,created_at timestamptz default now());
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
 grant usage on schema public,auth to anon,authenticated,service_role;
 grant execute on function auth.uid(),auth.jwt() to anon,authenticated,service_role;
 -- Emulate generous default Supabase grants to prove migration revokes them.
 alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
 alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;`);
 await db.exec(await leadMigration());await db.exec(await tenantMigration());return db;
}
export function asRole(db,role,userId,fn,aal="aal1"){
 if(!["authenticated","anon","service_role"].includes(role))throw new Error("unsupported role");
 return db.transaction(async tx=>{
  await tx.exec(`set local role ${role}`);
  await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[userId??""]);
  await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({aal})]);
  return fn(tx);
 });
}
export async function addTestUser(db,id,email,confirmed=false){await db.query("insert into auth.users(id,email,email_confirmed_at) values ($1,$2,case when $3 then now() else null end)",[id,email,confirmed])}
