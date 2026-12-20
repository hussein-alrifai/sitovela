import { describe,expect,it } from "vitest";
import { concepts, industryIds, workflowIds, faqIds, palette } from "../src/config/home";
import { templates } from "../src/config/catalog";
import en from "../src/messages/en.json";
import itMessages from "../src/messages/it.json";
describe("homepage concept and content data",()=>{
  it("uses only approved template IDs and distinct local demo concepts",()=>{
    expect(new Set(concepts.map(c=>c.id)).size).toBe(concepts.length);
    expect(concepts.every(c=>templates.includes(c.id))).toBe(true);
    expect(concepts.every(c=>palette.includes(c.color))).toBe(true);
  });
  it("provides bilingual copy for every demo concept, industry, step and question",()=>{
    for(const dict of [en.landing,itMessages.landing]){
      for(const c of concepts) expect(dict.concepts[c.id].headline.length).toBeGreaterThan(0);
      for(const id of industryIds) expect(dict.industries[id].description.length).toBeGreaterThan(0);
      for(const id of workflowIds) expect(dict.workflow[id].title.length).toBeGreaterThan(0);
      for(const id of faqIds) expect(dict.faq[id].a.length).toBeGreaterThan(0);
    }
  });
});
