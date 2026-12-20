import {describe,it,expect,vi} from "vitest";
import {leadHref,leadSchema,leadSnapshot,leadContext,leadEstimateQuery} from "../src/config/leads";
import {defaultEstimate} from "../src/config/pricing";
import {handleLead} from "../src/server/lead-intake";
import type {IntakeSettings} from "../src/server/lead-settings";
const origin="https://sitovela.example";
const id="a6fe71c5-6032-41d7-9e45-60807de4c86c",reference="5f58869b-f51e-4af9-891b-42fc60091c11";
const sample={requestId:id,locale:"en",kind:"quote",name:"Sample User",email:"sample@example.com",business:"Sample Shop",phone:"",message:"This is a fictional example.",acknowledged:true,website:"",context:"estimate=1&template=atelier&plan=business&billing=annual&creation=managed"};
const live:Extract<IntakeSettings,{mode:"live"}>={mode:"live",origin,privacyUrl:origin+"/privacy",dbUrl:"https://database.example",dbKey:"fake-service-role",hashKey:"fake-secret-long-enough-for-tests-123456",notify:{apiKey:"fake-resend",from:"sender@example.com",to:"owner@example.com"}};
const request=(data:unknown=sample,from=origin,contentType="application/json")=>new Request(origin+"/api/leads",{method:"POST",headers:{origin:from,"content-type":contentType},body:JSON.stringify(data)});
describe("lead request validation and estimate snapshot",()=>{
 it("propagates only valid estimate IDs and counts",()=>{
  const config={...defaultEstimate,plan:"professional" as const,template:"studio" as const,quantities:{page:99}};
  expect(leadHref("quote",config)).toContain("kind=quote");
  expect(leadContext(new URLSearchParams(leadEstimateQuery(config)))?.quantities.page).toBe(14);
  expect(leadContext(new URLSearchParams("template=atelier"))).toBeUndefined();
 });
 it("validates fields and rejects arbitrary prices, missing acknowledgement and controls",()=>{
  expect(leadSchema.safeParse(sample).success).toBe(true);
  for(const invalid of [{...sample,acknowledged:false},{...sample,email:"invalid"},{...sample,name:"x\n" + "z"},{...sample,message:"short"},{...sample,amount:0},{...sample,context:"a".repeat(513)}])expect(leadSchema.safeParse(invalid).success).toBe(false);
 });
 it("recalculates pricing on server and ignores forged amounts",()=>{
  const valid=leadSchema.parse({...sample,context:sample.context+"&firstYearCents=0&x-page=999"});
  const snap=leadSnapshot(valid)!;
  expect(snap.config.template).toBe("atelier");
  expect(snap.config.quantities.page).toBe(29);
  expect(snap.firstYearCents).toBe(232000);
 });
});
describe("lead endpoint",()=>{
 it("demo validates without contacting any provider",async()=>{
  const f=vi.fn<typeof fetch>();
  const r=await handleLead(request(),{mode:"demo"},f);
  expect(r.status).toBe(200);expect(await r.json()).toMatchObject({status:"demo",reference:expect.stringMatching(/^DEMO-/)});expect(f).not.toHaveBeenCalled();
 });
 it("rejects foreign origin, malformed content, bot field, oversized and disabled requests",async()=>{
  const f=vi.fn<typeof fetch>();
  expect((await handleLead(request(sample,"https://other.example"),live,f)).status).toBe(403);
  expect((await handleLead(request(sample,origin,"text/plain"),live,f)).status).toBe(415);
  expect((await handleLead(request({...sample,website:"bot"}),live,f)).status).toBe(400);
  expect((await handleLead(request({...sample,message:"a".repeat(13000)}),live,f)).status).toBe(400);
  expect((await handleLead(request(),{mode:"disabled"},f)).status).toBe(503);
  expect(f).not.toHaveBeenCalled();
 });
 it("stores normalized data first and sends a minimal founder-only notification",async()=>{
  const f=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({status:"saved",reference,notify:true})).mockResolvedValueOnce(Response.json({id:"message"})).mockResolvedValueOnce(new Response(null,{status:204}));
  const r=await handleLead(request(),live,f);expect(r.status).toBe(201);expect(await r.json()).toEqual({status:"received",reference});
  const stored=JSON.parse(String(f.mock.calls[0][1]?.body));expect(stored.p_payload.estimate.firstYearCents).toBe(118900);
  expect(stored.p_payload).not.toHaveProperty("context");expect(stored.p_payload).not.toHaveProperty("website");expect(stored.p_email_key).toMatch(/^[a-f0-9]{64}$/);expect(stored.p_email_key).not.toContain(sample.email);
  const mail=JSON.parse(String(f.mock.calls[1][1]?.body));expect(mail.to).toEqual(["owner@example.com"]);expect(mail.text).not.toContain(sample.email);expect(mail.text).not.toContain(sample.message);
  expect(JSON.parse(String(f.mock.calls[2][1]?.body))).toEqual({notification_state:"accepted"});
 });
 it("does not resend duplicate receipts; limit and conflict are explicit",async()=>{
  const f=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({status:"duplicate",reference,notify:false})).mockResolvedValueOnce(Response.json({status:"limited"})).mockResolvedValueOnce(Response.json({status:"conflict"}));
  expect((await handleLead(request(),live,f)).status).toBe(200);expect(f).toHaveBeenCalledTimes(1);
  expect((await handleLead(request(),live,f)).status).toBe(429);expect((await handleLead(request(),live,f)).status).toBe(409);expect(f).toHaveBeenCalledTimes(3);
 });
 it("fails closed on database failure and keeps a stored lead on notification failure",async()=>{
  const f=vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(null,{status:500}));
  expect((await handleLead(request(),live,f)).status).toBe(503);expect(f).toHaveBeenCalledTimes(1);
  f.mockReset().mockResolvedValueOnce(Response.json({status:"saved",reference,notify:true})).mockResolvedValueOnce(new Response(null,{status:500})).mockResolvedValueOnce(new Response(null,{status:204}));
  expect((await handleLead(request(),live,f)).status).toBe(201);expect(JSON.parse(String(f.mock.calls[2][1]?.body))).toEqual({notification_state:"failed"});
 });
});
