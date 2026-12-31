import {describe,it,expect} from "vitest";
import {platformRedirect,isPlatformHost,platformOrigin} from "../src/config/platform-domain";
import {hostnameSchema} from "../src/config/operations";
import {getAuthSettings} from "../src/server/auth-settings";
const env={SITE_ORIGIN:platformOrigin,AUTH_ALLOWED_ORIGIN:platformOrigin};
describe("SitoConTe domain cutover",()=>{
 it("redirects only explicit legacy hosts to fixed HTTPS origin and keeps aliases, locale paths and query",()=>{
  for(const host of ["sitovela.vercel.app","www.sitoconte.com"]){
   expect(platformRedirect(host,"GET","/s/beepure","?lang=it",env)?.href).toBe("https://sitoconte.com/s/beepure?lang=it");
   expect(platformRedirect(host,"HEAD","/en/workspace","?workspace=fictional",env)?.href).toBe("https://sitoconte.com/en/workspace?workspace=fictional");
  }
  expect(platformRedirect("sitovela.vercel.app","GET","//foreign.example","",env)?.origin).toBe(platformOrigin);
 });
 it("does not redirect before both origin settings are switched, POST actions, API or unlisted hosts",()=>{
  for(const host of ["sitoconte.com","customer.example","sitovela.vercel.app.evil.example"])expect(platformRedirect(host,"GET","/en","",env)).toBeNull();
  for(const method of ["POST","PUT","DELETE"])expect(platformRedirect("sitovela.vercel.app",method,"/en","",env)).toBeNull();
  expect(platformRedirect("sitovela.vercel.app","GET","/api/auth","",env)).toBeNull();
  expect(platformRedirect("sitovela.vercel.app","GET","/en","",{...env,AUTH_ALLOWED_ORIGIN:"https://sitovela.vercel.app"})).toBeNull();
  expect(platformRedirect("sitovela.vercel.app","GET","/en","",{...env,SITE_ORIGIN:"not a URL"})).toBeNull();
 });
 it("reserves primary platform domains while allowing unrelated customer domains",()=>{
  for(const host of ["sitoconte.com","www.sitoconte.com","sitovela.vercel.app"]){expect(isPlatformHost(host)).toBe(true);expect(hostnameSchema.safeParse(host).success).toBe(false)}
  expect(hostnameSchema.safeParse("example.com").success).toBe(true);
 });
 it("uses the new explicit Auth origin with the same project and does not infer a key or enable an incomplete config",()=>{
  const base={...env,AUTH_MODE:"live",AUTH_PRIVACY_URL:platformOrigin+"/it/privacy",AUTH_EMAIL_CONFIRMATION_READY:"true",SUPABASE_URL:"https://fictional.supabase.co",SUPABASE_PUBLISHABLE_KEY:"sb_publishable_fictional"};
  expect(getAuthSettings(base)).toMatchObject({mode:"live",origin:platformOrigin,url:base.SUPABASE_URL,secure:true});
  expect(getAuthSettings({...base,SUPABASE_PUBLISHABLE_KEY:""})).toEqual({mode:"disabled"});
 });
});
