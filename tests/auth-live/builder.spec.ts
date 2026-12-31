import {test,expect,type Page} from "@playwright/test";
import sharp from "sharp";
const origin="http://127.0.0.1:3110";
async function register(page:Page,email:string,business:string){
 await page.goto("/en/register");await page.getByLabel("Full name").fill("Builder Test");await page.getByLabel("Business name").fill(business);await page.getByLabel("Email address").fill(email);await page.getByLabel("Password",{exact:true}).fill("fictional-builder-password-123");await page.getByLabel("Confirm password",{exact:true}).fill("fictional-builder-password-123");await page.getByRole("checkbox").check();await page.getByRole("button",{name:"Create account",exact:true}).click();await expect(page.getByTestId("auth-receipt")).toBeVisible();await page.getByRole("link",{name:"Enter verification code"}).click();await expect(page).toHaveURL(/\/en\/verify-email$/);await page.getByLabel("Email address").fill(email);await page.getByLabel("Six-digit email code").fill("123456");await page.getByRole("button",{name:"Verify email",exact:true}).click();await expect(page).toHaveURL(/\/en\/account$/)
}
async function saved(page:Page){await expect(page.getByText(/^Saved · revision /)).toBeVisible({timeout:15000})}
test("owner builds multilingual site, uploads private media, publishes immutable versions and restores or unpublishes",async({page,browser})=>{
 test.setTimeout(100000);page.setDefaultTimeout(15000);
 await register(page,"builder-owner@example.com","Builder Studio");await page.getByRole("button",{name:"Create workspace"}).click();await expect(page.getByTestId("workspace-summary")).toContainText("Builder Studio");
 await page.getByRole("link",{name:"Customer workspace",exact:true}).click();await expect(page).toHaveURL(/\/en\/workspace$/);await expect(page.getByRole("heading",{name:"My websites"})).toBeVisible();
 await page.getByLabel("Website name").fill("Builder Demo");await page.getByLabel("Default site language").selectOption("it");await page.getByRole("button",{name:"Continue",exact:true}).click();await page.getByRole("button",{name:"Continue",exact:true}).click();await page.getByRole("button",{name:"Create website project"}).click();await expect(page.getByRole("link",{name:/Builder Demo/})).toBeVisible();
 await page.getByRole("link",{name:/Builder Demo/}).click();await expect(page).toHaveURL(/\/en\/workspace\/[0-9a-f-]{36}$/);const editorUrl=page.url(),site=editorUrl.split("/").at(-1)!;
 await expect(page.locator(".rendered-site")).toHaveAttribute("data-template","studio");
 await page.getByLabel("Search sections").fill("no matching section ever");await expect(page.getByText("No matching sections.",{exact:true})).toBeVisible();await page.getByLabel("Search sections").clear();
 await page.getByRole("button",{name:"Preview only",exact:true}).click();await expect(page.locator(".builder-settings")).toBeHidden();await expect(page.locator(".rendered-site")).toBeVisible();await page.getByRole("button",{name:"Show editor",exact:true}).click();await expect(page.locator(".builder-settings")).toBeVisible();
 await page.getByRole("button",{name:"Design",exact:true}).click();
 for(const t of ["Tavola","Frame","Forma","Atelier","Terra","Forge","Pulse","Studio"]){await page.getByRole("button",{name:new RegExp("^"+t+" ")}).click();await expect(page.locator(".rendered-site")).toHaveAttribute("data-template",t.toLowerCase());await page.getByRole("button",{name:"Cancel",exact:true}).click()}
 await page.getByRole("button",{name:/^Tavola /}).click();await page.getByRole("button",{name:"Apply template"}).click();await saved(page);await expect(page.locator(".rendered-site")).toHaveAttribute("data-template","tavola");
 await page.getByLabel("Brand name").fill("Builder Restaurant");await saved(page);
 await page.getByRole("button",{name:"Pages",exact:true}).click();await page.locator("form").getByRole("combobox",{name:"Language",exact:true}).selectOption("en");await page.getByLabel("Page title",{exact:true}).last().fill("English home");await page.getByLabel("URL slug",{exact:true}).fill("home");await page.getByRole("button",{name:"Add page",exact:true}).click();await saved(page);await expect(page.locator(".rendered-site")).toHaveAttribute("lang","en");
 await page.getByRole("button",{name:"Editor",exact:true}).click();await page.getByLabel("Current page").selectOption({label:"Home · IT"});await page.getByLabel("Heading",{exact:true}).fill("Published headline");await saved(page);
 await page.getByRole("button",{name:"Media",exact:true}).click();const image=await sharp({create:{width:640,height:400,channels:3,background:"#b48864"}}).png().toBuffer();
 await page.getByLabel("Upload image").setInputFiles({name:"test-image.png",mimeType:"image/png",buffer:image});await expect(page.getByText("test-image.png",{exact:true})).toBeVisible({timeout:20000});const thumb=page.locator(".builder-media img");await expect(thumb).toBeVisible();const draftImagePath=(await thumb.getAttribute("src"))!;expect((await page.request.get(draftImagePath)).status()).toBe(200);
 const invalid=await page.request.post("/api/site-media/"+site,{headers:{origin,"content-type":"image/png","x-media-name":"bad.png"},data:Buffer.from("<svg>bad</svg>")});expect(invalid.status()).toBe(400);
 await page.getByRole("button",{name:"Editor",exact:true}).click();await page.getByRole("combobox",{name:"Image",exact:true}).selectOption({label:"test-image.png"});await page.getByLabel("Image description (alt text)").fill("Fictional test photograph");await saved(page);await expect(page.locator(".rendered-site img[alt='Fictional test photograph']")).toBeVisible();
 // Draft and media authorization; a visitor cannot fetch them.
 const guest=await browser.newContext();try{
  expect((await guest.request.get(origin+draftImagePath)).status()).toBe(404);
  expect((await guest.request.get(origin+"/s/"+site+"/it/home")).status()).toBe(404);
  await page.screenshot({path:test.info().outputPath("editor-desktop.png"),fullPage:true});
  await page.getByRole("button",{name:"Publication",exact:true}).click();await expect(page.getByRole("button",{name:"Publish saved draft"})).toBeDisabled();
  await page.goto("/en/account");await page.getByRole("button",{name:"Set up or verify authenticator"}).click();await page.getByRole("button",{name:"Set up authenticator",exact:true}).click();await page.getByLabel("Authenticator code").fill("246810");await page.getByRole("button",{name:"Verify authenticator",exact:true}).click();await expect(page.getByTestId("aal2")).toBeVisible();
  await page.goto(editorUrl);await expect(page.getByLabel("Heading",{exact:true})).toHaveValue("Published headline");await page.getByRole("button",{name:"Publication",exact:true}).click();
  await page.getByRole("button",{name:"Publish saved draft"}).click();await page.getByRole("button",{name:"Confirm",exact:true}).click();await expect(page.getByRole("link",{name:"Open published site"})).toBeVisible({timeout:15000});
  const live=await guest.newPage();await live.goto(origin+"/s/"+site+"/it/home");await expect(live.getByRole("heading",{name:"Published headline",exact:true})).toBeVisible();await expect(live.getByText("Sample image",{exact:false})).toHaveCount(0);const publicMedia=draftImagePath.replace("scope=draft","scope=public");expect((await guest.request.get(origin+publicMedia)).status()).toBe(200);
  await live.setViewportSize({width:390,height:844});expect(await live.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await live.screenshot({path:test.info().outputPath("published-mobile.png"),fullPage:true});
  await page.getByRole("button",{name:"Editor",exact:true}).click();await page.getByLabel("Heading",{exact:true}).fill("Updated draft headline");await saved(page);await live.reload();await expect(live.getByRole("heading",{name:"Published headline",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Publication",exact:true}).click();await page.getByRole("button",{name:"Publish saved draft"}).click();await page.getByRole("button",{name:"Confirm",exact:true}).click();await expect(page.getByRole("button",{name:"Restore",exact:true})).toHaveCount(2);await live.reload();await expect(live.getByRole("heading",{name:"Updated draft headline",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Restore",exact:true}).last().click();await page.getByRole("button",{name:"Confirm",exact:true}).click();await expect(page.getByRole("button",{name:"Restore",exact:true})).toHaveCount(3);await live.reload();await expect(live.getByRole("heading",{name:"Published headline",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Unpublish",exact:true}).click();await page.getByRole("button",{name:"Confirm",exact:true}).click();await expect(page.getByRole("link",{name:"Open published site"})).toHaveCount(0);expect((await guest.request.get(origin+"/s/"+site+"/it/home")).status()).toBe(404);expect((await guest.request.get(origin+publicMedia)).status()).toBe(404);
  await page.setViewportSize({width:390,height:844});await page.getByTestId("locale-it").click();await expect(page).toHaveURL(new RegExp("/it/workspace/"+site));await expect(page.getByRole("button",{name:"Editor",exact:true})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:test.info().outputPath("editor-mobile.png"),fullPage:true});
 }finally{await guest.close()}
});
test("anonymous and cross-origin builder and media requests rejected",async({request})=>{
 const site="4dd0f416-6656-4729-a1a8-c22c7555d41a";
 expect((await request.post("/api/builder",{headers:{origin},data:{operation:"read",site}})).status()).toBe(401);
 expect((await request.post("/api/builder",{headers:{origin:"https://other.example"},data:{operation:"read",site}})).status()).toBe(403);
 expect((await request.post("/api/site-media/"+site,{headers:{origin:"https://other.example","content-type":"image/png"},data:Buffer.from("x")})).status()).toBe(403)
});
