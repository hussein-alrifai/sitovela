import {describe,it,expect} from "vitest";
import { parse, TYPE, type MessageFormatElement } from "@formatjs/icu-messageformat-parser";
import en from "../src/messages/en.json";
import italian from "../src/messages/it.json";
import { defaultLocale,locales } from "../src/i18n/routing";
import { languageCookieValue,preferredLocale,languageCookieMaxAge,languageCookie,writeLanguagePreference } from "../src/i18n/preference";
import { publicPaths,isPublicPath,localizedPath,languageAlternates,stripLocale,counterpartPath } from "../src/i18n/paths";
import { formatCurrency,formatNumber,formatCalendarDate,formatBusinessDateTime,displayBusinessDateTime,formatStorageMb } from "../src/i18n/format";
import { globalClientMessages,messageLoaders } from "../src/i18n/messages";
import { parseSiteOrigin } from "../src/i18n/site-origin";

function flatten(value:Record<string,unknown>,prefix=""):Record<string,string>{
 const result:Record<string,string>={};
 for(const [key,child] of Object.entries(value)){
  const id=prefix+key;
  if(typeof child==="string")result[id]=child;
  else if(child&&typeof child==="object"&&!Array.isArray(child))Object.assign(result,flatten(child as Record<string,unknown>,id+"."));
  else throw new Error("Non-string translation: "+id);
 }
 return result;
}
function argumentSignature(nodes:MessageFormatElement[]):string[]{
 const found=new Set<string>();
 function visit(elements:MessageFormatElement[]){
  for(const node of elements){
   if(node.type===TYPE.literal||node.type===TYPE.pound)continue;
   found.add(`${node.value}:${node.type}`);
   if(node.type===TYPE.plural||node.type===TYPE.select){
    expect(Object.keys(node.options)).toContain("other");
    // Select choices and exact-number plural branches must match, while locale-specific plural categories may vary.
    if(node.type===TYPE.select)found.add("select:"+node.value+":"+Object.keys(node.options).sort().join(","));
    if(node.type===TYPE.plural)found.add("plural:"+node.value+":"+node.pluralType+":"+node.offset+":"+Object.keys(node.options).filter(k=>k.startsWith("=")).sort().join(","));
    for(const option of Object.values(node.options))visit(option.value);
   }else if(node.type===TYPE.tag)visit(node.children);
  }
 }
 visit(nodes);return [...found].sort();
}
describe("translation reliability",()=>{
 it("validates every ICU message, nonempty string, key and interpolation signature in both dictionaries",()=>{
  const a=flatten(en),b=flatten(italian);
  expect(Object.keys(b).sort()).toEqual(Object.keys(a).sort());
  expect(Object.keys(a).length).toBeGreaterThan(500);
  for(const [key,text] of Object.entries(a)){
   expect(text.trim(),key+" English").toBeTruthy();expect(b[key].trim(),key+" Italian").toBeTruthy();
   expect(argumentSignature(parse(b[key])),key).toEqual(argumentSignature(parse(text)));
  }
 });
 it("loads both typed dictionaries and exposes only required global client messages",async()=>{
  for(const locale of locales){
   const messages=(await messageLoaders[locale]()).default;
   const subset=globalClientMessages(messages);
   expect(Object.keys(subset).sort()).toEqual(["nav","public","theme"]);
   expect(subset.public.services.booking.name).toBe(messages.public.services.booking.name);
   expect(Object.keys(subset.public.services.booking).sort()).toEqual(["name","short"]);
   expect(JSON.stringify(subset).length).toBeLessThan(JSON.stringify(messages).length/4);
  }
 });
});
describe("preference and localized paths",()=>{
 it("keeps Italian as fallback and writes only a supported host-only preference",()=>{
  expect(preferredLocale(undefined)).toBe(defaultLocale);expect(preferredLocale("fr")).toBe("it");expect(preferredLocale("en")).toBe("en");
  expect(languageCookieValue("en",true)).toBe(`${languageCookie}=en; Path=/; Max-Age=${languageCookieMaxAge}; SameSite=Lax; Secure`);
  expect(languageCookieValue("it",false)).not.toContain("Secure");
  const browserDoc={cookie:""};writeLanguagePreference("en",browserDoc,false);expect(browserDoc.cookie).toContain("sitovela-locale=en");
 });
 it("resolves exactly 40 implemented content paths and safe localized counterparts",()=>{
  expect(publicPaths).toHaveLength(40);
  expect(new Set(publicPaths).size).toBe(40);
  for(const path of publicPaths){expect(isPublicPath(path)).toBe(true);expect(stripLocale(localizedPath("en",path))).toBe(path);expect(counterpartPath(localizedPath("it",path),"en")).toBe(localizedPath("en",path));}
  expect(isPublicPath("/api/health")).toBe(false);expect(isPublicPath("/services/no-such")).toBe(false);
  expect(()=>localizedPath("it","//external.example")).toThrow();
  expect(()=>localizedPath("it","/services?other=1")).toThrow();
  expect(languageAlternates("/services/booking")).toEqual({it:"/it/services/booking",en:"/en/services/booking","x-default":"/it/services/booking"});
 });
 it("validates an optional origin without inventing a domain",()=>{
  expect(parseSiteOrigin(undefined)).toBeUndefined();expect(parseSiteOrigin("")).toBeUndefined();
  expect(parseSiteOrigin("https://example.test/")).toBe("https://example.test");
  expect(parseSiteOrigin("http://localhost:3000")).toBe("http://localhost:3000");
  for(const bad of ["example.com","javascript:alert(1)","https://user:pass@example.com","https://example.com/path","https://example.com/?x=1","https://example.com/#test"])expect(()=>parseSiteOrigin(bad),bad).toThrow();
 });
});
describe("shared formatters",()=>{
 it("formats euro integer cents, numeric quantities and storage per locale",()=>{
  expect(formatCurrency(1900,"en")).toBe("€19");
  expect(formatCurrency(1950,"en")).toBe("€19.50");
  expect(formatCurrency(1950,"it")).toContain("19,50");
  expect(formatNumber(12345.5,"en")).toBe("12,345.5");expect(formatNumber(12345.5,"it")).toBe("12.345,5");
  expect(formatStorageMb(500,"it")).toBe("500 MB");expect(formatStorageMb(2000,"en")).toBe("2 GB");
  expect(()=>formatCurrency(1.5,"it")).toThrow();expect(()=>formatStorageMb(-1,"en")).toThrow();
 });
 it("formats date-only values and timezone-qualified instants without drifting the date",()=>{
  expect(formatCalendarDate("2026-12-19","en")).toBe("19 December 2026");
  expect(formatCalendarDate("2026-12-19","it")).toBe("19 dicembre 2026");
  expect(formatBusinessDateTime("2026-12-19T23:30:00Z","it")).toContain("20 dic");
  expect(formatBusinessDateTime("2026-07-01T10:00:00Z","it")).toContain("12:00");
  expect(()=>formatCalendarDate("2026-02-31","it")).toThrow();
  expect(()=>formatBusinessDateTime("2026-12-19T10:00","en")).toThrow();
 });
 it("accepts PostgreSQL microsecond timestamps and safely displays invalid inbox dates",()=>{
  for(const locale of ["en","it"] as const){
   const expected=formatBusinessDateTime("2026-12-31T12:34:56.123Z",locale);
   expect(formatBusinessDateTime("2026-12-31T12:34:56.123456+00:00",locale)).toBe(expected);
   expect(displayBusinessDateTime("2026-12-31T12:34:56.123456+00:00",locale)).toBe(expected);
   for(const bad of ["","invalid","2026-02-31T12:34:56Z","2026-12-31T12:34:56"]){
    expect(()=>formatBusinessDateTime(bad,locale)).toThrow();
    expect(displayBusinessDateTime(bad,locale)).toBe("—");
   }
  }
 });
});
