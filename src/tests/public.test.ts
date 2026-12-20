import { describe,it,expect } from "vitest";
import {serviceIds,solutionIds,solutions,servicePlans,serviceHref,solutionHref,isServiceId,isSolutionId,serviceFeatureIds,solutionFeatureIds,journeyIds} from "../src/config/public";
import {plans,templates} from "../src/config/catalog";
import en from "../src/messages/en.json";
import italian from "../src/messages/it.json";
describe("public routing and planned entitlement mapping",()=>{
 it("covers the six planned service divisions and eight unique industry templates",()=>{
  expect(serviceIds).toHaveLength(6);expect(solutionIds).toHaveLength(8);
  expect(new Set(solutionIds.map(id=>solutions[id].template))).toEqual(new Set(templates));
  expect(isServiceId("unknown")).toBe(false);expect(isSolutionId("unknown")).toBe(false);
  for(const id of serviceIds)expect(serviceHref(id)).toBe("/services/"+id);
  for(const id of solutionIds){expect(solutionHref(id)).toBe("/solutions/"+id);expect(solutions[id].services.every(s=>isServiceId(s))).toBe(true);}
 });
 it("does not imply booking or commerce at lower plan levels",()=>{
  expect(servicePlans.booking).toEqual(plans.filter(p=>p.booking).map(p=>p.id));
  expect(servicePlans.commerce).toEqual(plans.filter(p=>p.commerce).map(p=>p.id));
  expect(solutions.retail.plan).toBe("business");
  expect(solutions.salons.plan).toBe("professional");
  expect(solutions.hospitality.plan).toBe("essential");
 });
 it("has complete bilingual service, solution and journey entries",()=>{
  for(const locale of [en,italian]){
   for(const id of serviceIds){expect(locale.public.services[id].description).toBeTruthy();for(const f of serviceFeatureIds)expect(locale.public.services[id].features[f].description).toBeTruthy();}
   for(const id of solutionIds){expect(locale.public.solutions[id].template).toBeTruthy();for(const f of solutionFeatureIds)expect(locale.public.solutions[id].features[f].description).toBeTruthy();}
   for(const id of journeyIds)expect(locale.public.how.steps[id].description).toBeTruthy();
  }
 });
});
