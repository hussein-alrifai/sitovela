import {describe,it,expect} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import sharp from "sharp";
import {builderTemplates,starterDocument,starterStyles,styledStarter,cloneSection,siteDocumentSchema,documentUsage,fitsPlan,validActionLinks,newPage,newBlock,referencedMedia,builderRequestSchema,safeHref} from "../src/config/site-builder";
import {WebsiteRenderer} from "../src/components/website-renderer";
import {normalizeMediaImage} from "../src/server/media-image";
import {builderOptions,validStorageKey} from "../src/server/builder-settings";
import type {AuthSettings} from "../src/server/auth-settings";
const site="4dd0f416-6656-4729-a1a8-c22c7555d41a";
describe("site document and template renderer",()=>{
 it("all 8 original builder templates produce valid documents in Italian and English and unique layout signatures",()=>{
  const keys=new Set<string>();
  for(const template of builderTemplates)for(const locale of ["it","en"] as const){
   const d=starterDocument(template,"Test Business",locale);expect(siteDocumentSchema.safeParse(d).success).toBe(true);expect(validActionLinks(d)).toBe(true);expect(fitsPlan(d,"essential")).toBe(true);
   const html=renderToStaticMarkup(createElement(WebsiteRenderer,{site,document:d,page:d.pages[0],published:true}));expect(html).toContain('data-template="'+template+'"');expect(html).toContain("Test Business");expect(html).not.toContain("Sample image");expect(html).not.toContain("Immagine dimostrativa");expect(html).toContain('/s/'+site+'/'+locale+'/contact');if(locale==="en")keys.add(d.pages[0].blocks.map(b=>b.kind).join(","))
  }expect(keys.size).toBe(8);
 });
 it("preserves readable navigation and tool links while keeping real media identifiers",()=>{
  const d=starterDocument("studio","Test","it");d.pages.push(newPage("en","home","Home"));
  d.brand.logo="5edb5c78-c170-4b0d-891d-4c8dd2c147d2";
  const html=renderToStaticMarkup(createElement(WebsiteRenderer,{site,address:"beepure",document:d,page:d.pages[0],published:true,tools:{origin:"https://example.test",booking:true,catalog:true,menu:true,blog:true}}));
  expect(html).toContain('href="/s/beepure"');expect(html).toContain('href="/s/beepure/it/contact"');expect(html).toContain('href="/s/beepure/en/home"');
  for(const tool of ["booking","catalog","menu","blog"])expect(html).toContain('https://example.test/s/beepure/it/tools/'+tool);
  expect(html).toContain(site);expect(html).toContain(d.brand.logo);expect(html).not.toContain('href="/s/'+site+'/');
 });
 it("all starter variants respect the existing schema, links, plan and clone isolation",()=>{for(const t of builderTemplates)for(const l of ["it","en"] as const)for(const style of starterStyles){const d=styledStarter(t,"Studio",l,style);expect(siteDocumentSchema.safeParse(d).success).toBe(true);expect(validActionLinks(d)).toBe(true);expect(fitsPlan(d,"essential")).toBe(true);const b=d.pages[0].blocks[0],copy=cloneSection(b);expect(copy.id).not.toBe(b.id);expect(copy.items).not.toBe(b.items);d.pages[0].blocks.push(copy);expect(siteDocumentSchema.safeParse(d).success).toBe(true)}});
 it("shows a real preview-only illustration, not on published site",()=>{
  const d=starterDocument("studio","Test","en"),html=renderToStaticMarkup(createElement(WebsiteRenderer,{site,document:d,page:d.pages[0],published:false}));expect(html).toContain("Sample image");expect(html).toContain("photo-studio")
 });
 it("counts unique slugs separately from website languages",()=>{const d=starterDocument("tavola","Test","it");d.pages.push(newPage("en","home","Home"));expect(documentUsage(d)).toEqual({pages:2,languages:2});expect(fitsPlan(d,"essential")).toBe(false);expect(fitsPlan(d,"professional")).toBe(true)});
 it("rejects schema expansion, duplicate pages, missing homes, unsupported templates and unsafe URLs",()=>{
  const d=starterDocument("studio","Test","it");expect(siteDocumentSchema.safeParse({...d,script:"alert(1)"}).success).toBe(false);expect(siteDocumentSchema.safeParse({...d,template:"unknown"}).success).toBe(false);
  expect(siteDocumentSchema.safeParse({...d,pages:[...d.pages,d.pages[0]]}).success).toBe(false);expect(siteDocumentSchema.safeParse({...d,pages:[d.pages[1]]}).success).toBe(false);
  for(const url of ["javascript:alert(1)","data:text/html,test","//external.example","https://bad.example/<script>","https://bad.example/\\test"])expect(safeHref.safeParse(url).success).toBe(false);
  expect(safeHref.safeParse("https://example.com/contact").success).toBe(true);expect(safeHref.safeParse("page:contact").success).toBe(true)
 });
 it("draft can be incomplete, but dangling page action is detected",()=>{const d=starterDocument("frame","Test","it");d.pages=d.pages.filter(p=>p.slug==="home");expect(siteDocumentSchema.safeParse(d).success).toBe(true);expect(validActionLinks(d)).toBe(false)});
 it("all structured block kinds supported; alt text and media references required",()=>{const d=starterDocument("atelier","Test","it"),b=newBlock("products","it");b.media=site;d.pages[0].blocks.push(b);expect(siteDocumentSchema.safeParse(d).success).toBe(false);b.alt="Example product";expect(siteDocumentSchema.safeParse(d).success).toBe(true);expect(referencedMedia(d).has(site)).toBe(true)});
 it("renderer escapes text, even when it contains markup-like characters",()=>{const d=starterDocument("terra","<script>alert(1)</script>","it"),html=renderToStaticMarkup(createElement(WebsiteRenderer,{site,document:d,page:d.pages[0],published:true}));expect(html).not.toContain("<script>");expect(html).toContain("&lt;script&gt;")});
 it("strict requests reject arbitrary actions and injected fields",()=>{expect(builderRequestSchema.safeParse({operation:"read",site,role:"owner"}).success).toBe(false);expect(builderRequestSchema.safeParse({operation:"delete_site",site}).success).toBe(false)});
 it("media and publication need explicit independent modes and server key",()=>{const auth={mode:"live"} as AuthSettings;expect(builderOptions(auth,{WORKSPACE_MODE:"live",BUILDER_MODE:"live"})).toEqual({enabled:true,publish:false,media:false});expect(builderOptions(auth,{WORKSPACE_MODE:"live",BUILDER_MODE:"live",PUBLISH_MODE:"live",MEDIA_MODE:"live",SUPABASE_SERVICE_ROLE_KEY:"sb_secret_test"})).toEqual({enabled:true,publish:true,media:true});expect(validStorageKey("sb_publishable_test")).toBe(false)});
});
describe("media normalization",()=>{
 it("decodes real image, bounds output, converts to WebP and strips metadata",async()=>{const input=await sharp({create:{width:2600,height:100,channels:3,background:"#b48761"}}).png().toBuffer();const out=await normalizeMediaImage(input,"image/png");expect(out.width).toBe(2400);expect(out.sha256).toMatch(/^[a-f0-9]{64}$/);const meta=await sharp(out.bytes).metadata();expect(meta.format).toBe("webp");expect(meta.exif).toBeUndefined()});
 it("rejects SVG, fake bytes and spoofed MIME",async()=>{const input=await sharp({create:{width:20,height:20,channels:3,background:"#aabbcc"}}).png().toBuffer();await expect(normalizeMediaImage(input,"image/jpeg")).rejects.toThrow();await expect(normalizeMediaImage(Buffer.from("<svg></svg>"),"image/svg+xml")).rejects.toThrow();await expect(normalizeMediaImage(Buffer.from("not png"),"image/png")).rejects.toThrow()});
});
