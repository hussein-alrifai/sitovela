import {test,expect} from "@playwright/test";
test("owner publishes checkout, confirms a test order, exposes menu QR and blog, opens support, and respects optional statistics",async({page})=>{
 test.setTimeout(80000);page.setDefaultTimeout(15000);
 await page.goto("/en/register");
 await page.getByLabel("Full name").fill("Operations Test");await page.getByLabel("Business name").fill("Operations Studio");await page.getByLabel("Email address").fill("operations-owner@example.com");await page.getByLabel("Password",{exact:true}).fill("fictional-operations-password-123");await page.getByLabel("Confirm password",{exact:true}).fill("fictional-operations-password-123");await page.getByRole("checkbox").check();await page.getByRole("button",{name:"Create account",exact:true}).click();
 await expect(page.getByTestId("auth-receipt")).toBeVisible();await page.getByRole("link",{name:"Enter verification code"}).click();await page.getByLabel("Email address").fill("operations-owner@example.com");await page.getByLabel("Six-digit email code").fill("123456");await page.getByRole("button",{name:"Verify email",exact:true}).click();await expect(page).toHaveURL(/\/en\/account$/);
 await page.getByRole("button",{name:"Create workspace"}).click();await expect(page.getByTestId("workspace-summary")).toContainText("Operations Studio");
 await page.getByRole("button",{name:"Set up or verify authenticator"}).click();await page.getByRole("button",{name:"Set up authenticator",exact:true}).click();await page.getByLabel("Authenticator code").fill("246810");await page.getByRole("button",{name:"Verify authenticator",exact:true}).click();await expect(page.getByTestId("aal2")).toBeVisible();
 await page.getByRole("link",{name:"Customer workspace",exact:true}).click();await expect(page).toHaveURL(/\/en\/workspace$/);await expect(page.getByRole("heading",{name:"My websites"})).toBeVisible();
 await page.getByLabel("Default site language").selectOption("it");await page.getByLabel("Website name").fill("Forge Workshop");await expect(page.getByLabel("Website name")).toHaveValue("Forge Workshop");await page.getByRole("button",{name:"Continue",exact:true}).click();await page.getByRole("button",{name:/^Forge /}).click();await page.getByRole("button",{name:"Continue",exact:true}).click();const created=page.waitForResponse(r=>r.url().endsWith("/api/operations")&&r.request().method()==="POST");await page.getByRole("button",{name:"Create website project"}).click();expect((await created).ok()).toBe(true);await expect(page.getByRole("link",{name:/Forge Workshop/})).toBeVisible({timeout:15000});

 await page.getByRole("link",{name:/Forge Workshop/}).click();await expect(page.locator(".rendered-site")).toHaveAttribute("data-template","forge");
 await expect(page).toHaveURL(/\/en\/workspace\/[0-9a-f-]{36}$/);
 const site=new URL(page.url()).pathname.split("/").at(-1)!;
 expect(site).toMatch(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
 await page.getByRole("button",{name:"Publication",exact:true}).click();
 await page.getByRole("button",{name:"Publish saved draft"}).click();await page.getByRole("button",{name:"Confirm",exact:true}).click();
 const published=page.getByRole("link",{name:"Open published site"});await expect(published).toBeVisible();await expect(published).toHaveAttribute("href","/s/forge-workshop");const publicAddress="forge-workshop";
 await page.goto("/en/workspace");await page.getByRole("link",{name:"Business operations"}).click();await expect(page).toHaveURL(/workspace\/operations\?workspace=/);const w=new URL(page.url()).searchParams.get("workspace")!;
 const origin="http://127.0.0.1:3110";
 async function api(endpoint:string,data:object){const r=await page.request.post(endpoint,{headers:{origin},data});expect(r.ok(),await r.text()).toBe(true);return r.json()}
 const operation=(module:string,operation:string,value:object)=>api("/api/operations",{action:"write",workspace:w,module,operation,value});
 const growth=(module:string,operation:string,value:object)=>api("/api/growth",{action:"write",workspace:w,module,operation,value});
 const product=(await operation("products","create",{sku:"TEST-01",name:"Demo product",description:"Fictional",price_cents:1299,active:true})).id;
 await operation("products","stock",{id:product,delta:8,reason:"Fictional restock"});await operation("products","public_tool",{site,enabled:true});
 await page.goto("/en/workspace");await page.getByRole("link",{name:"Commerce & growth"}).click();await expect(page.getByRole("heading",{name:"Published website setting"})).toBeVisible();
 await page.getByLabel("Visibility").selectOption("true");await page.getByRole("button",{name:"Save setting"}).click();await expect(page.getByText("Forge Workshop: Enabled")).toBeVisible();
 await growth("promotions","create",{site,code:"DEMO",percent:10,max_uses:10,ends_at:new Date(Date.now()+3600000).toISOString()});
 const guest=await page.context().browser()!.newPage();
 await guest.goto(origin+"/s/"+publicAddress+"/it/tools/catalog");await expect(guest.getByRole("heading",{name:"Carrello di prova"})).toBeVisible();await guest.getByLabel("Quantità").fill("2");await guest.getByLabel("Codice promozionale (facoltativo)").fill("DEMO");await guest.getByRole("button",{name:"Calcola totale"}).click();await expect(guest.getByText("Totale di prova",{exact:false})).toBeVisible();await guest.getByRole("checkbox").check();await guest.getByRole("button",{name:"Invia ordine di prova"}).click();await expect(guest.getByRole("status")).toContainText("Ordine di prova registrato");
 await page.getByRole("button",{name:"Refresh",exact:true}).click();await expect(page.getByText("Demo ·",{exact:false})).toBeVisible();await page.getByLabel("Search orders").fill("no-such-order");await expect(page.locator(".growth-order")).toHaveCount(0);await page.getByRole("button",{name:"Clear filters"}).click();await expect(page.locator(".growth-order")).toHaveCount(1);await page.getByLabel("Order status").selectOption("pending");await page.getByRole("button",{name:"Clear filters"}).click();await page.getByLabel("Next status").selectOption("confirmed");await page.getByRole("button",{name:"Apply test transition"}).click();await expect(page.locator(".growth-order .admin-pill")).toHaveText("Confirmed");
 await page.getByRole("button",{name:"Restaurant menu"}).click();await expect(page.getByRole("heading",{name:"Add dish"})).toBeVisible();
 await growth("menu","create",{site,locale:"it",category:"Demo",name:"Test dish",description:"Demo",allergens:"Manually checked",price_cents:900,position:0,active:true});await growth("menu","site_setting",{site,enabled:true});
 await guest.goto(origin+"/s/"+publicAddress+"/it/tools/menu");await expect(guest.getByText("Test dish")).toBeVisible();const qr=await guest.request.get(origin+"/api/menu-qr?site="+publicAddress+"&lang=it");expect(qr.ok()).toBe(true);expect(qr.headers()["content-type"]).toBe("image/png");expect((await qr.body()).subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
 const post=(await growth("blog","create",{site,locale:"it",slug:"news",title:"Test news",excerpt:"Demo",body:"Plain <script> text"})).id;await growth("blog","site_setting",{site,enabled:true});await growth("blog","state",{id:post,expected:"draft",next:"published"});
 await guest.goto(origin+"/s/"+publicAddress+"/it/tools/blog");await guest.getByRole("link",{name:"Leggi articolo"}).click();await expect(guest.getByText("Plain <script> text",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Support",exact:true}).click();await expect(page.getByRole("heading",{name:"Open a support ticket"})).toBeVisible();await page.getByLabel("Subject").fill("Demo support request");await page.getByLabel("Message",{exact:true}).fill("Fictional support");await page.getByRole("button",{name:"Open ticket"}).click();await expect(page.getByText("Demo support request",{exact:true})).toBeVisible();
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 const deny=await page.request.post("/api/growth",{headers:{origin:"https://other.example"},data:{action:"read",workspace:w,module:"orders"}});expect(deny.status()).toBe(403);
 // V0.45: merchant opt-in alone no longer starts client-side analytics.
 await growth("analytics","site_setting",{site,enabled:true});
 async function count(){const r=await api("/api/growth",{action:"read",workspace:w,module:"analytics"});return r.data.records.filter((x:{website_id:string})=>x.website_id===site).reduce((n:number,x:{views:number})=>n+x.views,0)}
 const base=await count();
 let views=0;guest.on("request",r=>{if(r.url().endsWith("/api/public-growth")&&r.postData()?.includes('"action":"view"'))views++});
 await guest.goto(origin+"/s/"+publicAddress+"/it/home");await expect(guest.getByText("Statistiche facoltative",{exact:true})).toBeVisible();
 expect(views).toBe(0);
 await guest.getByRole("button",{name:"Rifiuta statistiche"}).click();await expect(guest.getByRole("button",{name:"Rifiuta statistiche"})).toHaveAttribute("aria-pressed","true");
 await guest.reload();await expect(guest.getByRole("button",{name:"Rifiuta statistiche"})).toHaveAttribute("aria-pressed","true");expect(views).toBe(0);expect(await count()).toBe(base);
 const view=guest.waitForResponse(r=>r.url().endsWith("/api/public-growth")&&r.request().postData()?.includes('"action":"view"')===true);
 await guest.getByRole("button",{name:"Consenti statistiche"}).click();expect((await view).ok()).toBeTruthy();await expect.poll(count).toBe(base+1);
 expect(views).toBe(1);
 await guest.getByRole("button",{name:"Rifiuta statistiche"}).click();await guest.reload();await expect(guest.getByRole("button",{name:"Rifiuta statistiche"})).toHaveAttribute("aria-pressed","true");expect(views).toBe(1);expect(await count()).toBe(base+1);
 const noConsent=await guest.request.post(origin+"/api/public-growth",{headers:{origin},data:{action:"view",site}});expect(noConsent.status()).toBe(400);
 await guest.close();
});
