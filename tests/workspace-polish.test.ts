import {describe,it,expect} from "vitest";
import {workspaceSelection,workspaceActions,workspaceUsage,workspaceHome} from "../src/config/workspace-dashboard";
import {filterOrders,summarizeOrders,orderExport,defaultOrderFilter} from "../src/config/order-insights";
import {plans} from "../src/config/catalog";
import type {AccessWorkspace} from "../src/config/workspaces";
const id="550e8400-e29b-41d4-a716-446655440000",other="550e8400-e29b-41d4-a716-446655440001";
function workspace(plan:AccessWorkspace["plan_id"],role:AccessWorkspace["role"]="owner"):AccessWorkspace{
 const p=plans.find(x=>x.id===plan)!;
 return {id,name:"Demo",created_at:"2026-12-31T12:00:00Z",role,plan_id:plan,limits:{pages:p.pages,site_languages:p.siteLanguages,storage_mb:p.storageMb,team_members:p.teamMembers,booking:p.booking,commerce:p.commerce,product_limit:p.productLimit},team_used:1,pending_count:0,can_create:role==="owner",can_manage:false,content_access:["owner","business_admin","content_editor"].includes(role),booking_access:p.booking&&["owner","business_admin","employee"].includes(role),commerce_access:p.commerce&&["owner","business_admin","store_manager"].includes(role),websites:[],members:[],invitations:[]};
}
describe("workspace dashboard",()=>{
 it("selects only authorized workspace IDs (including non-manager roles)",()=>{
  const base={kind:"ready" as const,aal2:false,platform_role:null,platform_privileged:false,workspaces:[workspace("business"),{...workspace("professional","content_editor"),id:other}]};
  expect(workspaceSelection(base,other)?.role).toBe("content_editor");
  expect(workspaceSelection(base,undefined)?.id).toBe(id);
  expect(workspaceSelection(base,[id,other])).toBeUndefined();
  expect(workspaceSelection(base,"outside")).toBeUndefined();
  expect(workspaceSelection({kind:"unavailable"},id)).toBeUndefined();
  expect(workspaceHome("it",other)).toBe("/it/workspace?workspace="+other);
 });
 it("shows owner and plan-appropriate links and preserves ID across each",()=>{
  const keys=(p:AccessWorkspace["plan_id"],role:AccessWorkspace["role"]="owner")=>workspaceActions(workspace(p,role),"en",true,true).map(x=>x.key);
  expect(keys("essential")).not.toContain("bookings");
  expect(keys("professional")).toContain("bookings");
  expect(keys("professional")).not.toContain("orders");
  expect(keys("business")).toContain("orders");
  expect(keys("business","business_admin")).not.toContain("billing");
  expect(keys("business","store_manager")).toEqual([]);
  expect(workspaceActions(workspace("business"),"it",false,true)).toEqual([]);
  expect(workspaceActions(workspace("business"),"it",true,false).every(a=>a.href.startsWith("/it/workspace/operations?workspace="+id))).toBe(true);
 });
 it("counts reserved invitations against available seats without confusing drafts with published sites",()=>{
  const w={...workspace("professional"),team_used:1,pending_count:1};
  expect(workspaceUsage(w)).toEqual({projects:0,projectLimit:3,seats:1,pending:1,seatsAvailable:1});
 });
});
describe("sandbox order insights",()=>{
 const orders=[{id:"A",website_id:id,state:"pending",fulfillment:"pickup",alias:"Demo visitor",total_cents:500},{id:"B",website_id:other,state:"completed",fulfillment:"shipping",alias:"Example",total_cents:1400,email:"private@example.com",request_payload:{secret:true}},{id:"C",website_id:id,state:"refunded",fulfillment:"shipping",alias:"Other",total_cents:900}];
 it("combines status, website, fulfillment and search criteria without mutating original data",()=>{
  expect(filterOrders(orders,{...defaultOrderFilter,site:id,state:"pending",fulfillment:"pickup",query:"demo"},{})).toEqual([orders[0]]);
  expect(filterOrders(orders,{...defaultOrderFilter,query:"other shop"},{[other]:"Other Shop"})).toEqual([orders[1]]);
  expect(orders).toHaveLength(3);
 });
 it("sums completed test values only, excluding unfulfilled and refunded orders",()=>{
  expect(summarizeOrders(orders)).toEqual({count:3,pending:1,fulfilling:0,completed:1,completedCents:1400});
  expect(summarizeOrders([{state:"completed",total_cents:-1}]).completedCents).toBe(0);
 });
 it("exports only the filtered sandbox report and excludes customer identity and request payload",()=>{
  const report=orderExport([orders[1]]);expect(report.kind).toBe("sitovela_test_order_report");expect(report.orders[0].order_id).toBe("B");
  const json=JSON.stringify(report);expect(json).not.toContain("private@example.com");expect(json).not.toContain("Example");expect(json).not.toContain("request_payload");
 });
});
