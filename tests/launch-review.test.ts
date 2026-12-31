import {describe,it,expect,vi} from "vitest";
import {launchAction,launchResponse,makeLaunchReview} from "../src/config/launch-review";
import {qaCases,qaRead} from "../src/config/qa";
import {notificationEmailSettings,sendFounderEmailTest} from "../src/server/notification-email";
const reviewer="00000000-0000-4000-8000-000000000001";
const latest=qaCases.map((c,i)=>({id:"00000000-0000-4000-8000-"+String(i+1).padStart(12,"0"),case_id:c.id,scope:"hosted" as const,outcome:"pass" as const,evidence:"Fictional test",created_at:"2026-12-31T12:00:00Z",reviewer}));
const ready=qaRead.parse({build:"a".repeat(64),release:"0.60",case_count:41,latest,history:[],builds:[],external_checks:10,blocking_feedback:0,open_privacy:0,guards:{catalogue:true,tables_locked:true,qa_rpcs_scoped:true,prior_guards:true}});
describe("launch review",()=>{
 it("never approves commercial launch, even with full evidence",()=>{
  const result=makeLaunchReview(ready,[],"off");
  expect(launchResponse.parse(result)).toMatchObject({version:"1.00",evidenceReady:true,commercialLaunch:false,hosted:{passed:41}});
  expect(makeLaunchReview({...ready,open_privacy:1},[],"off").evidenceReady).toBe(false);
  expect(makeLaunchReview({...ready,build:"local-0.60"},[],"off").evidenceReady).toBe(false);
  expect(makeLaunchReview({...ready,latest:[]},[],"off").evidenceReady).toBe(false);
 });
 it("rejects duplicated records and arbitrary payloads",()=>{
  expect(()=>makeLaunchReview({...ready,latest:[...latest.slice(0,40),latest[0]]},[],"off")).toThrow();
  expect(launchAction.safeParse({action:"email_test",to:"someone@example.com"}).success).toBe(false);
  expect(launchAction.safeParse({action:"email_test"}).success).toBe(true);
 });
});
describe("optional fixed inbox test",()=>{
 const env={NOTIFICATION_EMAIL_MODE:"test",RESEND_API_KEY:"re_fictional",NOTIFICATION_EMAIL_FROM:"sender@example.com",NOTIFICATION_EMAIL_TO:"owner@example.com"};
 it("does not fetch when off, incomplete or typo",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const settings of [notificationEmailSettings({}),notificationEmailSettings({...env,NOTIFICATION_EMAIL_MODE:"live"}),notificationEmailSettings({...env,NOTIFICATION_EMAIL_TO:"bad"})])expect(await sendFounderEmailTest(settings,f)).toBe("email_disabled");
  expect(f).not.toHaveBeenCalled();
 });
 it("sends a fixed message and uses the same daily idempotency key",async()=>{
  const f=vi.fn<typeof fetch>().mockResolvedValue(new Response(null,{status:200}));
  const settings=notificationEmailSettings(env),now=new Date("2026-12-31T12:00:00Z");
  expect(await sendFounderEmailTest(settings,f,now)).toBe("email_accepted");
  await sendFounderEmailTest(settings,f,now);
  expect(f.mock.calls[0][0]).toBe("https://api.resend.com/emails");
  const opts=f.mock.calls[0][1]!;
  expect(JSON.parse(String(opts.body))).toMatchObject({from:env.NOTIFICATION_EMAIL_FROM,to:[env.NOTIFICATION_EMAIL_TO]});
  expect(new Headers(opts.headers).get("Idempotency-Key")).toBe(new Headers(f.mock.calls[1][1]?.headers).get("Idempotency-Key"));
  f.mockRejectedValue(new Error("private provider error"));
  expect(await sendFounderEmailTest(settings,f,now)).toBe("email_unavailable");
 });
});
