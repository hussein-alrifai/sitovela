import { describe,it,expect } from "vitest";
import { plans } from "../src/config/catalog";
import { extras,defaultEstimate,calculateEstimate,maxQuantity,normalizeEstimate,readEstimate,writeEstimate } from "../src/config/pricing";

describe("founder's commercial catalog",()=>{
 it("preserves all approved plan prices, 10-month annual pricing and all 14 extras",()=>{
  expect(plans.map(p=>[p.monthlyCents,p.annualCents,p.managedSetupCents])).toEqual([[1900,19000,14900],[3900,39000,29900],[6900,69000,49900]]);
  expect(extras.map(e=>[e.id,e.cents,e.period])).toEqual([
   ["page",3900,"once"],["logo",7900,"once"],["migration",9900,"once"],["language",5900,"once"],
   ["google",7900,"once"],["photography",14900,"once"],["seo",14900,"once"],["redesign",19900,"once"],
   ["storage",500,"month"],["team",500,"month"],["email",2900,"once"],["editing",2500,"once"],["content",4900,"month"],["custom",null,"quote"]
  ]);
 });
 it("computes recurring charges, zero self setup and known first-year value for each plan",()=>{
  for(const plan of plans){
   const monthly=calculateEstimate({...defaultEstimate,plan:plan.id});
   expect(monthly.monthlyCharge).toBe(plan.monthlyCents);
   expect(monthly.firstYear).toBe(plan.monthlyCents*12);
   expect(monthly.oneTime).toBe(0);
   expect(monthly.annualCharge).toBe(0);
   const annual=calculateEstimate({...defaultEstimate,plan:plan.id,billing:"annual"});
   expect(annual.monthlyCharge).toBe(0);
   expect(annual.annualCharge).toBe(plan.annualCents);
   expect(annual.firstYear).toBe(plan.annualCents);
   expect(annual.annualSavings).toBe(plan.monthlyCents*2);
  }
 });
 it("annual managed estimate separates monthly add-ons, once fees and quoted work",()=>{
  const value=calculateEstimate({plan:"professional",billing:"annual",creation:"managed",quantities:{page:2,language:1,storage:2,team:1,content:1,custom:1}});
  expect(value).toMatchObject({setup:29900,oneTimeExtras:13700,oneTime:43600,monthlyExtras:6400,monthlyCharge:6400,annualCharge:39000,firstYear:159400,subsequentYear:115800,quoteRequested:true,storageMb:12000,teamMembers:4});
  expect(value.lines.find(l=>l.id==="custom")?.totalCents).toBeNull();
 });
 it("monthly extras remain monthly and count exactly 12 periods, while one-time extras occur once",()=>{
  const value=calculateEstimate({plan:"business",billing:"monthly",creation:"managed",quantities:{editing:2,email:1,storage:1}});
  expect(value).toMatchObject({monthlyCharge:7400,annualCharge:0,oneTime:57800,firstYear:146600,subsequentYear:88800,storageMb:10000});
 });
 it("does not extend pages or languages through labour purchases; clamps plan changes and caps",()=>{
  const value=normalizeEstimate({plan:"essential",billing:"monthly",creation:"self",quantities:{page:29,language:4,storage:100,team:2,logo:3}});
  expect(value.quantities).toEqual({page:4,storage:10,team:2,logo:1});
  expect(maxQuantity(extras.find(x=>x.id==="language")!,"professional")).toBe(1);
  expect(calculateEstimate(value).plan.pages).toBe(5);
  expect(calculateEstimate(value).plan.siteLanguages).toBe(1);
 });
 it("validates hostile or malformed query data and only stores recognized IDs and bounded counts",()=>{
  const input=new URLSearchParams("plan=unknown&creation=bad&billing=bad&x-page=99999&x-language=2&x-team=-1&x-storage=1.5&x-logo=Infinity&x-custom=1&x-madeup=55&tag=a&tag=b");
  const config=readEstimate(input);
  expect(config).toEqual({...defaultEstimate,quantities:{page:4,custom:1}});
  const clean=writeEstimate(input,config);
  expect(clean.get("plan")).toBeNull();
  expect(clean.get("x-page")).toBe("4");
  expect(clean.get("x-language")).toBeNull();
  expect(clean.getAll("tag")).toEqual(["a","b"]);
  expect(readEstimate(clean)).toEqual(config);
  // Unknown/unrelated input is not propagated to a generated share link.
  const share=writeEstimate(new URLSearchParams(),config);
  expect([...share.keys()].sort()).toEqual(["x-custom","x-page"]);
 });
 it("encodes, restores, and resets real estimates without storing customer details",()=>{
  const config={plan:"business",billing:"annual",creation:"managed",quantities:{page:2,language:4,storage:2,custom:1}} as const;
  const query=writeEstimate(new URLSearchParams("campaign=pilot"),config);
  expect(readEstimate(query)).toEqual(config);
  expect(writeEstimate(query,defaultEstimate).toString()).toBe("campaign=pilot");
 });
});
