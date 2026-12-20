import {test,expect} from "@playwright/test";
test("bilingual test legal pages and preview-disabled new services",async({page,request})=>{
 for(const [path,title] of [["/en/privacy","Privacy notice"],["/it/privacy","Informativa sulla privacy"],["/en/cookies","Cookie information"],["/en/terms","Development terms"]]){
  await page.goto(path);await expect(page.getByRole("heading",{name:title,exact:true})).toBeVisible();await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content",/noindex/);
 }
 for(const p of ["/api/operations","/api/operations-admin","/api/public-booking","/api/stripe-test-webhook"])expect((await request.post(p,{data:{}})).status()).toBe(503);
});
