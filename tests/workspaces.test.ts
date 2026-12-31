import {resolveWorkspaceRoute,workspaceRoute} from "../src/config/workspace-route";
import {describe,it,expect,vi} from "vitest";
import {workspaceRequestSchema,accessSnapshotSchema} from "../src/config/workspaces";
import {handleWorkspace,readWorkspaceSnapshot,workspaceEnabled,type WorkspacePorts} from "../src/server/workspace-intake";
import type {LiveAuth} from "../src/server/auth-settings";
const id="550e8400-e29b-41d4-a716-446655440000",other="550e8400-e29b-41d4-a716-446655440001",date="2026-12-20T15:00:00Z";
const live:LiveAuth={mode:"live",origin:"https://test.example",url:"https://test.supabase.co",key:"sb_publishable_fake",privacyUrl:"https://test.example/privacy",secure:true};
const valid={operation:"create_workspace",name:"Studio"};
const req=(data:unknown=valid,origin=live.origin)=>new Request(live.origin+"/api/workspace",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(data)});
const row={id,name:"Studio",created_at:date,role:"owner",plan_id:"essential",limits:{pages:5,site_languages:1,storage_mb:500,team_members:1,booking:false,commerce:false,product_limit:0},team_used:1,pending_count:0,can_create:true,can_manage:false,content_access:true,booking_access:false,commerce_access:false,websites:[{id:other,workspace_id:id,name:"Website",default_locale:"it",state:"draft",created_at:date}],members:[],invitations:[]};
const data={workspaces:[row],aal2:false,platform_role:null,platform_privileged:false};
const ports=()=>({verified:vi.fn(async()=>true),snapshot:vi.fn(async()=>({data,error:null})),create:vi.fn<WorkspacePorts["create"]>(async()=>({data:id,error:null}))}) satisfies WorkspacePorts;
describe("workspace and team foundation",()=>{
 it("requires explicit live authentication and workspace opt-in",()=>{expect(workspaceEnabled(live,{})).toBe(false);expect(workspaceEnabled(live,{WORKSPACE_MODE:"live"})).toBe(true);expect(workspaceEnabled({mode:"demo"},{WORKSPACE_MODE:"live"})).toBe(false)});
 it("rejects ownership injection, plan changes and platform role escalation",()=>{for(const bad of [{...valid,owner_user_id:id},{operation:"set_plan",workspaceId:id,plan:"business"},{operation:"invite_member",workspaceId:id,email:"a@example.com",role:"super_admin"},{operation:"invite_member",workspaceId:id,email:"a@example.com",role:"owner"}])expect(workspaceRequestSchema.safeParse(bad).success).toBe(false)});
 it("validates website drafts and scoped role requests",()=>{const good={operation:"create_website",workspaceId:id,requestId:other,name:"Draft",defaultLocale:"it"};expect(workspaceRequestSchema.safeParse(good).success).toBe(true);for(const wrong of [{...good,state:"published"},{...good,workspaceId:"invalid"},{...good,defaultLocale:"fr"},{...good,name:" "}])expect(workspaceRequestSchema.safeParse(wrong).success).toBe(false)});
 it("disabled and origin/JSON validation call no provider",async()=>{const factory=vi.fn(ports);expect((await handleWorkspace(req(),live,false,factory)).status).toBe(503);expect((await handleWorkspace(req(valid,"https://foreign.example"),live,true,factory)).status).toBe(403);expect((await handleWorkspace(req({operation:"create_workspace",name:"x".repeat(4000)}),live,true,factory)).status).toBe(400);expect(factory).not.toHaveBeenCalled()});
 it("requires verified identity before mutation",async()=>{const p=ports();p.verified.mockResolvedValue(false);expect((await handleWorkspace(req(),live,true,()=>p)).status).toBe(401);expect(p.create).not.toHaveBeenCalled()});
 it("returns only safe status and server-generated invitation token on success",async()=>{const p=ports();const r=await handleWorkspace(req(),live,true,()=>p);expect(await r.json()).toEqual({status:"workspace_created"});expect(r.headers.get("cache-control")).toContain("no-store");const invitation=await handleWorkspace(req({operation:"invite_member",workspaceId:id,email:"A@example.com",role:"content_editor"}),live,true,()=>p);const body=await invitation.json();expect(body.status).toBe("invitation_created");expect(body.code).toMatch(/^[a-f0-9]{64}$/);expect(p.create.mock.calls[1][1]).toBe(body.code)});
 it("maps provider denial, cap, validation and unexpected errors to safe statuses",async()=>{for(const [code,http,status] of [["42501",403,"forbidden"],["23514",409,"limit"],["22023",400,"invalid"],["PGRST202",503,"unavailable"]] as const){const p:WorkspacePorts={...ports(),create:async()=>({data:null,error:{code}})};const r=await handleWorkspace(req(),live,true,()=>p);expect(r.status).toBe(http);expect(await r.json()).toEqual({status})}});
 it("parses owned workspace and validates exact entitlement catalogue",async()=>{expect((await readWorkspaceSnapshot(ports())).kind).toBe("ready");expect(accessSnapshotSchema.safeParse({...data,workspaces:[{...row,limits:{...row.limits,team_members:5}}]}).success).toBe(false)});
 it("fails closed on role scope mismatch, foreign site and platform privilege without MFA",async()=>{for(const bad of [{...data,platform_role:"super_admin",platform_privileged:true},{...data,workspaces:[{...row,websites:[{...row.websites[0],workspace_id:other}]}]},{...data,workspaces:[{...row,can_manage:true}]}])expect(accessSnapshotSchema.safeParse(bad).success).toBe(false);expect(await readWorkspaceSnapshot({...ports(),snapshot:async()=>({data:null,error:"provider error"})})).toEqual({kind:"unavailable"})});
});

describe("workspace route selection",()=>{
 const base=accessSnapshotSchema.parse(data);
 const own=base.workspaces[0];
 const ready={kind:"ready" as const,...base};
 const admin={...own,id:other,role:"business_admin" as const,websites:[]};
 const employee={...admin,role:"employee" as const};
 it("redirects only to the single eligible workspace and preserves the module",()=>{
  expect(resolveWorkspaceRoute(ready,undefined)).toEqual({kind:"redirect",workspace:own});
  expect(resolveWorkspaceRoute(ready,id)).toEqual({kind:"selected",workspace:own});
  expect(workspaceRoute("it","operations",id,"crm")).toBe("/it/workspace/operations?workspace="+id+"&module=crm");
 });
 it("shows a choice for multiple eligible workspaces without selecting automatically",()=>{
  expect(resolveWorkspaceRoute({...ready,workspaces:[own,admin]},undefined)).toEqual({kind:"choose",workspaces:[own,admin]});
 });
 it("never substitutes another workspace for an explicit foreign, blank, duplicated or unauthorized ID",()=>{
  for(const requested of [other,"",[id,id]])expect(resolveWorkspaceRoute(ready,requested)).toEqual({kind:"forbidden"});
  expect(resolveWorkspaceRoute({...ready,workspaces:[own,employee]},other)).toEqual({kind:"forbidden"});
 });
 it("handles absent membership and unavailable provider without throwing",()=>{
  expect(resolveWorkspaceRoute({...ready,workspaces:[employee]},undefined)).toEqual({kind:"empty"});
  expect(resolveWorkspaceRoute({kind:"unavailable"},undefined)).toEqual({kind:"unavailable"});
  expect(resolveWorkspaceRoute({kind:"disabled"},undefined)).toEqual({kind:"unavailable"});
 });
});
