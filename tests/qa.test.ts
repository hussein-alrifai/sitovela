import {describe,it,expect} from "vitest";
import {qaBuild} from "../src/server/qa-build";
import {qaCases,qaRequest,qaRead,qaSummary,reviewState} from "../src/config/qa";
import {registrationOpen,publicTestActionsOpen} from "../src/server/preview-controls";
import {getAuthSettings} from "../src/server/auth-settings";
import {checkoutEnabled,analyticsEnabled} from "../src/server/growth-settings";
import {readStrictJson} from "../src/server/strict-json";
const build="a".repeat(64),requestId="00000000-0000-4000-8000-000000000001";
const record={action:"record",build,caseId:"DEP01",scope:"hosted",outcome:"pass",evidence:"Fictional test result",requestId,expected:null};
const blank={build,release:"0.60",case_count:41,latest:[],history:[],builds:[],external_checks:0,blocking_feedback:0,open_privacy:0,guards:{catalogue:true,tables_locked:true,qa_rpcs_scoped:true,prior_guards:true}};
describe("QA case evidence",()=>{
 it("separates environment-only redeploys of the same Git commit",()=>{
  const base={VERCEL_GIT_COMMIT_SHA:"a".repeat(40),VERCEL_DEPLOYMENT_ID:"dpl_Fictional1234"};
  expect(qaBuild(base)).toMatch(/^[a-f0-9]{64}$/);expect(qaBuild({...base,VERCEL_DEPLOYMENT_ID:"dpl_Fictional5678"})).not.toBe(qaBuild(base));expect(qaBuild({VERCEL_GIT_COMMIT_SHA:base.VERCEL_GIT_COMMIT_SHA})).toBe("local-0.60");
 });
 it("has 41 unique bilingual cases with instructions and expected outcomes",()=>{
  expect(qaCases).toHaveLength(41);expect(new Set(qaCases.map(c=>c.id)).size).toBe(41);
  expect(qaCases.every(c=>c.en&&c.it&&c.steps_en&&c.steps_it&&c.expected_en&&c.expected_it)).toBe(true);
 });
 it("validates strict request fields and bounded nonblank evidence",()=>{
  expect(qaRequest.safeParse(record).success).toBe(true);
  for(const payload of [{...record,reviewer:"forged"},{...record,caseId:"FAKE"},{...record,scope:"other"},{...record,outcome:"approved"},{...record,evidence:""},{...record,evidence:"a".repeat(801)},{...record,build:"wrong"}])expect(qaRequest.safeParse(payload).success).toBe(false);
 });
 it("does not interpret local passes as hosted results or treat external evidence as launch approval",()=>{
  const attempt={id:requestId,case_id:"DEP01",scope:"local",outcome:"pass",evidence:"Fictional",created_at:"2026-12-21T12:00:00Z",reviewer:requestId};
  const data=qaRead.parse({...blank,latest:[attempt],history:[attempt],external_checks:10});
  expect(qaSummary(data,"local")).toEqual({passed:1,failed:0,blocked:0,untested:40});
  expect(qaSummary(data,"hosted").passed).toBe(0);
  expect(reviewState(data,[])).toBe("not_ready");
 });
 it("only returns review-ready after all hosted results, guards, external evidence and no blockers",()=>{
  const latest=qaCases.map((c,i)=>({id:"00000000-0000-4000-8000-"+String(i+1).padStart(12,"0"),case_id:c.id,scope:"hosted",outcome:"pass",evidence:"Fictional",created_at:"2026-12-21T12:00:00Z",reviewer:requestId}));
  const data=qaRead.parse({...blank,latest,external_checks:10});
  expect(reviewState(data,[])).toBe("evidence_ready");
  expect(reviewState({...data,blocking_feedback:1},[])).toBe("not_ready");
  expect(reviewState({...data,guards:{...data.guards,tables_locked:false}},[])).toBe("not_ready");
  expect(reviewState(data,[{id:"billing",state:"incomplete"}])).toBe("not_ready");
  expect(reviewState({...data,build:"local-0.60"},[])).toBe("not_ready");
 });
});
describe("Controlled deployment gates",()=>{
 it("backs off on pause or typo while leaving existing defaults compatible",()=>{
  expect(registrationOpen({})).toBe(true);expect(registrationOpen({REGISTRATION_MODE:"closed"})).toBe(false);expect(registrationOpen({REGISTRATION_MODE:"typo"})).toBe(false);
  expect(publicTestActionsOpen({})).toBe(true);expect(publicTestActionsOpen({PUBLIC_TEST_ACTIONS:"paused"})).toBe(false);expect(publicTestActionsOpen({PUBLIC_TEST_ACTIONS:"typo"})).toBe(false);
 });
 it("pauses public checkout and aggregate views even when all other flags are enabled",()=>{
  const env={AUTH_MODE:"live",AUTH_ALLOWED_ORIGIN:"https://site.example",AUTH_PRIVACY_URL:"https://site.example/it/privacy",SUPABASE_URL:"https://db.example",SUPABASE_PUBLISHABLE_KEY:"sb_publishable_fictional",AUTH_EMAIL_CONFIRMATION_READY:"true",WORKSPACE_MODE:"live",BUILDER_MODE:"live",PUBLISH_MODE:"live",OPERATIONS_MODE:"live",GROWTH_MODE:"live",PUBLIC_CHECKOUT_MODE:"test",ANALYTICS_MODE:"aggregate",SUPABASE_SERVICE_ROLE_KEY:"sb_secret_fictional"};
  const auth=getAuthSettings(env);expect(checkoutEnabled(auth,env)).toBe(true);expect(analyticsEnabled(auth,env)).toBe(true);
  expect(checkoutEnabled(auth,{...env,PUBLIC_TEST_ACTIONS:"paused"})).toBe(false);expect(analyticsEnabled(auth,{...env,PUBLIC_TEST_ACTIONS:"paused"})).toBe(false);
 });
 it("distinguishes malformed JSON, unsupported content type and declared size",async()=>{
  const req=(body:string,type="application/json",more={} as Record<string,string>)=>new Request("https://site.example/api/qa",{method:"POST",headers:{"content-type":type,...more},body});
  expect(await readStrictJson(req("{" ),100)).toEqual({ok:false,status:400});
  expect(await readStrictJson(req("{}","text/plain"),100)).toEqual({ok:false,status:415});
  expect(await readStrictJson(req("{}","application/json",{"content-length":"101"}),100)).toEqual({ok:false,status:413});
  expect(await readStrictJson(req('{"a":1}'),100)).toEqual({ok:true,data:{a:1}});
 });
});
