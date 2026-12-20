import {PGlite} from "@electric-sql/pglite";
import {readFile} from "node:fs/promises";
const sql=path=>readFile(new URL(path,import.meta.url),"utf8");
export const tenantMigration=()=>sql("../../supabase/migrations/20261220_010_tenant_foundation.sql");
export const leadMigration=()=>sql("../../supabase/migrations/20261220_008_lead_intake.sql");
export async function makeTestDatabase(){
 const db=new PGlite();await db.waitReady;
 // Minimal local identity/roles fixture, not a hosted Supabase instance.
 await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
 create schema auth; create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema public,auth to anon,authenticated,service_role;
 grant execute on function auth.uid() to anon,authenticated,service_role;
 -- Emulate generous default Supabase grants to prove migration revokes them.
 alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
 alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;`);
 await db.exec(await leadMigration());await db.exec(await tenantMigration());return db;
}
export function asRole(db,role,userId,fn){
 if(!["authenticated","anon","service_role"].includes(role))throw new Error("unsupported role");
 return db.transaction(async tx=>{
  await tx.exec(`set local role ${role}`);
  await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[userId??""]);
  return fn(tx);
 });
}
export async function addTestUser(db,id,email,confirmed=false){await db.query("insert into auth.users(id,email,email_confirmed_at) values ($1,$2,case when $3 then now() else null end)",[id,email,confirmed])}
