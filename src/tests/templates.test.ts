import {describe,it,expect} from "vitest";
import {templateIds,templateDetails,templatePlan,templateHref,templatePricingHref,filterTemplates,isTemplateId,isTemplateFilter} from "../src/config/templates";
import {solutions,solutionIds} from "../src/config/public";
import {publicPaths} from "../src/i18n/paths";
import {readEstimate,writeEstimate,defaultEstimate,calculateEstimate} from "../src/config/pricing";
describe("template gallery",()=>{
 it("maps the eight approved designs one-to-one onto the eight industries",()=>{
  expect(templateIds).toHaveLength(8);
  expect(new Set(templateIds.map(id=>templateDetails[id].solution))).toEqual(new Set(solutionIds));
  for(const id of templateIds)expect(solutions[templateDetails[id].solution].template).toBe(id);
 });
 it("recommends the approved plan for each industry",()=>{
  expect(Object.fromEntries(templateIds.map(id=>[id,templatePlan(id)]))).toEqual({studio:"professional",tavola:"professional",frame:"essential",forma:"professional",atelier:"business",terra:"essential",forge:"essential",pulse:"professional"});
 });
 it("provides complete stable route and pricing links",()=>{
  expect(publicPaths).toContain("/templates");
  for(const id of templateIds){expect(publicPaths).toContain(templateHref(id));expect(templatePricingHref(id)).toBe(`/pricing?template=${id}&plan=${templatePlan(id)}#configure`)}
 });
 it("filters by use case and rejects unrecognized IDs",()=>{
  expect(filterTemplates("all")).toHaveLength(8);expect(filterTemplates("appointments")).toHaveLength(4);expect(filterTemplates("store")).toEqual(["atelier"]);expect(filterTemplates("showcase")).toHaveLength(3);
  expect(isTemplateId("Studio")).toBe(false);expect(isTemplateId(null)).toBe(false);expect(isTemplateFilter("unknown")).toBe(false);
 });
 it("validates and round trips selection without affecting estimates",()=>{
  const selected=readEstimate(new URLSearchParams("template=atelier&plan=business"));
  expect(selected.template).toBe("atelier");
  expect(readEstimate(writeEstimate(new URLSearchParams("other=1"),selected))).toEqual(selected);
  expect(readEstimate(new URLSearchParams("template=unknown")).template).toBeUndefined();
  expect(writeEstimate(new URLSearchParams("template=atelier"),defaultEstimate).has("template")).toBe(false);
  expect(calculateEstimate(selected).firstYear).toBe(calculateEstimate({...selected,template:undefined}).firstYear);
 });
});
