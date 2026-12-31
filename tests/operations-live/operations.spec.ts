import {test,expect} from "@playwright/test";
test("owner creates initialized Forge project and manages CRM and stock using scoped live RPCs",async({page})=>{
 test.setTimeout(80000);page.setDefaultTimeout(15000);
 await page.goto("/en/register");
 await page.getByLabel("Full name").fill("Operations Test");await page.getByLabel("Business name").fill("Operations Studio");await page.getByLabel("Email address").fill("operations-owner@example.com");await page.getByLabel("Password",{exact:true}).fill("fictional-operations-password-123");await page.getByLabel("Confirm password",{exact:true}).fill("fictional-operations-password-123");await page.getByRole("checkbox").check();await page.getByRole("button",{name:"Create account",exact:true}).click();
 await expect(page.getByTestId("auth-receipt")).toBeVisible();await page.getByRole("link",{name:"Enter verification code"}).click();await page.getByLabel("Email address").fill("operations-owner@example.com");await page.getByLabel("Six-digit email code").fill("123456");await page.getByRole("button",{name:"Verify email",exact:true}).click();await expect(page).toHaveURL(/\/en\/account$/);
 await page.getByRole("button",{name:"Create workspace"}).click();await expect(page.getByTestId("workspace-summary")).toContainText("Operations Studio");
 await page.getByRole("button",{name:"Set up or verify authenticator"}).click();await page.getByRole("button",{name:"Set up authenticator",exact:true}).click();await page.getByLabel("Authenticator code").fill("246810");await page.getByRole("button",{name:"Verify authenticator",exact:true}).click();await expect(page.getByTestId("aal2")).toBeVisible();
 await page.getByRole("link",{name:"Customer workspace",exact:true}).click();await expect(page).toHaveURL(/\/en\/workspace$/);await expect(page.getByRole("heading",{name:"My websites"})).toBeVisible();
 await page.getByLabel("Website name").fill("Forge Workshop");await expect(page.getByLabel("Website name")).toHaveValue("Forge Workshop");await page.getByRole("button",{name:"Continue",exact:true}).click();await page.getByRole("button",{name:/^Forge /}).click();await page.getByRole("button",{name:"Continue",exact:true}).click();const created=page.waitForResponse(r=>r.url().endsWith("/api/operations")&&r.request().method()==="POST");await page.getByRole("button",{name:"Create website project"}).click();expect((await created).ok()).toBe(true);await expect(page.getByRole("link",{name:/Forge Workshop/})).toBeVisible({timeout:15000});
 await page.getByRole("link",{name:/Forge Workshop/}).click();await expect(page.locator(".rendered-site")).toHaveAttribute("data-template","forge");
 await page.goto("/en/workspace");await page.getByRole("link",{name:"Business operations"}).click();await expect(page.getByRole("heading",{name:"Request a managed project"})).toBeVisible();await page.getByLabel("Project brief").fill("Fictional website request");await page.getByRole("button",{name:"Submit request"}).click();await expect(page.getByText("Fictional website request",{exact:true})).toBeVisible();
 // Simulate the precise PostgreSQL timestamp response which previously crashed the inbox.
 const siteId="550e8400-e29b-41d4-a716-446655440000";
 const baseRecord={website_id:siteId,email:"visitor@example.com",message:"Fictional test",state:"new",contact_id:null,updated_at:"2026-12-31T12:34:56.123456+00:00"};
 await page.route("**/api/enquiries",route=>route.fulfill({json:{status:"ready",publicEnabled:false,data:{settings:[],records:[
  {...baseRecord,id:"550e8400-e29b-41d4-a716-446655440001",alias:"Microsecond fixture",created_at:baseRecord.updated_at},
  {...baseRecord,id:"550e8400-e29b-41d4-a716-446655440002",alias:"Invalid date fixture",created_at:"invalid"}
 ]}}}));
 await page.getByRole("button",{name:"Contacts",exact:true}).click();
 await expect(page.getByText("Microsecond fixture",{exact:true})).toBeVisible();
 await expect(page.locator("article").filter({hasText:"Invalid date fixture"}).locator("small")).toContainText("—");
 await expect(page.getByRole("heading",{name:"Add contact",exact:true})).toBeVisible();
 await page.unroute("**/api/enquiries");await page.getByLabel("Name",{exact:true}).fill("Demo client");await page.getByLabel("Email",{exact:true}).fill("demo@example.com");await page.getByRole("button",{name:"Save",exact:true}).click();await expect(page.getByText("Demo client",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Products & stock"}).click();await page.getByLabel("SKU",{exact:true}).fill("TEST-01");await page.getByLabel("Product name").fill("Demo product");await page.getByLabel("Price in EUR").fill("12.99");await page.getByRole("button",{name:"Save",exact:true}).nth(1).click();await expect(page.locator(".ops-record").getByText("Demo product",{exact:true})).toBeVisible();
 await page.getByLabel("Quantity change (+ or −)").fill("8");await page.getByLabel("Reason",{exact:true}).fill("Fictional restock");await page.getByRole("button",{name:"Save",exact:true}).nth(2).click();await expect(page.getByText("8 in stock",{exact:false})).toBeVisible();
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:test.info().outputPath("operations-mobile.png"),fullPage:true});
 const w=new URL(page.url()).searchParams.get("workspace")!;const deny=await page.request.post("/api/operations",{headers:{origin:"https://other.example"},data:{action:"read",workspace:w,module:"crm"}});expect(deny.status()).toBe(403);
 await page.getByTestId("locale-it").click();await expect(page).toHaveURL(/\/it\/workspace\/operations\?workspace=/);
});
