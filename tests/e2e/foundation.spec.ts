import { expect, test } from "@playwright/test";
import {brand} from "../../src/config/brand";
import {roadmap} from "../../src/config/roadmap";
test("root redirects to Italian, with private preview and no indexing", async ({page}) => {
  const response = await page.goto("/");
  await expect(page).toHaveURL(/\/it$/);
  await expect(page.locator("html")).toHaveAttribute("lang","it");
  await expect(page.getByRole("heading", {name: "Il tuo sito. La nostra responsabilità."})).toBeVisible();
  expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
});
test("language switch keeps route and plan prices", async ({page}) => {
  await page.goto("/it");
  await page.getByRole("link",{name:"Esplora il progetto"}).click();
  await expect(page).toHaveURL(/\/it\/project$/);
  await page.getByRole("link",{name:"EN — English",exact:true}).click();
  await expect(page).toHaveURL(/\/en\/project$/);
  await expect(page.locator("html")).toHaveAttribute("lang","en");
  await expect(page.getByRole("heading",{name:"The project",exact:true})).toBeVisible();
  await expect(page.getByTestId("plan-essential")).toContainText("€19");
  await expect(page.getByTestId("plan-professional")).toContainText("€39");
  await expect(page.getByTestId("plan-business")).toContainText("€69");
  await expect(page.locator(".roadmap li")).toHaveCount(roadmap.length);
  await expect(page.locator(".roadmap li").last().locator(".milestone-version")).toHaveText("V"+roadmap[roadmap.length-1].version);
  await page.getByRole("link",{name:"IT — Italiano",exact:true}).click();
  await expect(page).toHaveURL(/\/it\/project$/);
});
test("health and unsupported locales", async ({request}) => {
  const health = await request.get("/api/health");
  expect(health.ok()).toBeTruthy();
  expect(await health.json()).toMatchObject({status:"ok",version:brand.version,commercialLaunch:false});
  expect((await request.get("/fr")).status()).toBe(404);
  expect((await request.get("/it/unknown")).status()).toBe(404);
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /");
});
test("mobile navigation and no horizontal overflow", async ({page}) => {
  await page.setViewportSize({width: 390,height: 844});
  await page.goto("/en");
  await expect(page.getByRole("heading", {name:"Your website. Our responsibility."})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.getByRole("link",{name:"Explore the project"}).click();
  await expect(page.getByTestId("plan-business")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});
