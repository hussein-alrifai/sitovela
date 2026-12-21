import { expect,test } from "@playwright/test";

test("homepage anchors, concept preview, and approved prices", async({page})=>{
  await page.goto("/en");
  await page.getByRole("link",{name:"See how to get started",exact:true}).click();
  await expect(page).toHaveURL(/#how-it-works$/);
  await page.getByRole("link",{name:"Explore templates",exact:true}).click();
  await expect(page).toHaveURL(/#templates$/);
  await expect(page.locator(".template-card")).toHaveCount(3);
  await expect(page.getByTestId("home-plan-essential")).toContainText("€19");
  await expect(page.getByTestId("home-plan-professional")).toContainText("€39");
  await expect(page.getByTestId("home-plan-business")).toContainText("€69");
  await expect(page.getByTestId("home-plan-business")).toContainText("100 products");
  await page.getByTestId("home-plan-business").getByRole("link").click();
  await expect(page).toHaveURL(/\/en\/pricing\?plan=business#configure$/);
});
test("homepage interactive demo edits, device mode and reset are local",async({page})=>{
  await page.goto("/en");
  const demo=page.getByTestId("home-demo"), frame=page.getByTestId("demo-frame");
  await demo.getByRole("button",{name:"Tavola Restaurants & cafés"}).click();
  await expect(frame).toContainText("At the table, together.");
  await demo.getByLabel("Example headline").fill("A fictional trattoria");
  await expect(frame).toContainText("A fictional trattoria");
  await demo.getByRole("button",{name:"Electric blue"}).click();
  expect(await frame.locator(".concept-site").evaluate(el=>getComputedStyle(el).getPropertyValue("--concept-accent").trim())).toBe("#2459e0");
  await demo.getByRole("button",{name:"Mobile preview"}).click();
  await expect(frame).toHaveClass(/demo-frame-mobile/);
  await expect(demo.getByRole("button",{name:"Mobile preview"})).toHaveAttribute("aria-pressed","true");
  await demo.getByRole("button",{name:"Reset demo"}).click();
  await expect(frame).toContainText("Space to imagine.");
  await expect(frame).toHaveClass(/demo-frame-desktop/);
  await demo.getByLabel("Example headline").fill("Temporary");
  await page.reload();
  await expect(demo.getByLabel("Example headline")).toHaveValue("");
});
test("FAQ expands by keyboard; Italian demo labels and matching prices",async({page})=>{
  await page.goto("/it");
  const question=page.getByText("Posso abbonarmi o pubblicare un sito oggi?",{exact:true});
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Non ancora. Questa è un'anteprima privata di sviluppo.",{exact:false})).toBeVisible();
  await expect(page.getByTestId("home-demo").getByRole("button",{name:"Anteprima mobile"})).toBeVisible();
  await expect(page.getByTestId("home-plan-professional")).toContainText("39");
  await page.getByRole("link",{name:"EN — English",exact:true}).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByTestId("home-demo").getByLabel("Example headline")).toBeVisible();
});
test("responsive landing and local photo asset in both themes", async({page,request})=>{
  const image=await request.get("/images/italian-concepts.webp");
  expect(image.ok()).toBeTruthy();
  expect(image.headers()["content-type"]).toContain("image/webp");
  await page.emulateMedia({reducedMotion:"reduce",colorScheme:"dark"});
  for(const viewport of [{width:320,height:780},{width:390,height:844},{width:768,height:900},{width:1440,height:900}]){
    await page.setViewportSize(viewport);
    await page.goto("/it");
    await expect(page.locator("html")).toHaveAttribute("data-theme","dark");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    await expect(page.locator(".hero-device-group")).toHaveCSS("animation-name","none");
    await page.getByRole("combobox",{name:"Aspetto"}).selectOption("light");
    await expect(page.locator("html")).toHaveAttribute("data-theme","light");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    await page.getByRole("combobox",{name:"Aspetto"}).selectOption("system");
  }
});
