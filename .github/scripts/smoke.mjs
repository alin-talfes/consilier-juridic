import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const errors = [];
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });

  await page.locator("#password").fill("1594309813");
  await page.locator('#loginForm button[type="submit"]').click();
  await page.locator("#app:not(.hidden)").waitFor();
  await page.locator(".module-card").first().waitFor();

  await page.locator('[data-view="legislatie"]').click();
  await page.locator(".reader").waitFor();
  assert.ok(await page.locator(".source-button").count() >= 1, "Bibliografia nu a fost randată");

  await page.locator('[data-view="interviu"]').click();
  await page.locator(".case-card").first().waitFor();
  assert.equal(await page.locator(".case-card").count(), 30, "Numărul de spețe afișate nu este 30");
  await page.locator('[data-case-variant="III"]').click();
  assert.equal(await page.locator(".case-card").count(), 6, "Filtrul de variantă nu funcționează");

  await page.goto("http://127.0.0.1:4173/#teste", { waitUntil: "domcontentloaded" });
  await page.locator(".exam-card").first().waitFor();
  assert.ok(await page.locator(".exam-card").count() > 0, "Testele grilă nu au fost randate");
  await page.locator("#exam-search").fill("procedură");
  await page.locator("#exam-search").fill("");
  const answerCard = page.locator(".exam-card").filter({ has: page.locator('input[type="radio"]') }).first();
  await answerCard.locator("summary").click();
  await answerCard.locator('input[type="radio"]').first().check();
  await answerCard.locator("[data-exam-check]").click();
  assert.notEqual(await answerCard.locator(".exam-result").textContent(), "", "Verificarea răspunsului nu a produs rezultat");

  await page.locator('[data-view="sinteza"]').click();
  await page.locator(".synthesis-card").first().waitFor();
  await page.locator("#exam-search").fill("drept");
  await page.locator("#exam-search").fill("");
  await page.locator(".synthesis-card").first().locator("summary").first().click();
  const note = page.locator(".synthesis-card textarea").first();
  await note.fill("test smoke browser");
  assert.ok(await page.evaluate(() => Object.values(localStorage).some(v => v.includes("test smoke browser"))), "Notițele nu s-au salvat în localStorage");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://127.0.0.1:4173/#interviu", { waitUntil: "domcontentloaded" });
  await page.locator(".case-card").first().waitFor();
  const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
  assert.ok(dimensions.scrollWidth <= dimensions.width + 1, `Overflow orizontal pe mobil: ${JSON.stringify(dimensions)}`);
  assert.deepEqual(errors, [], `Erori JavaScript în browser: ${errors.join("; ")}`);
  console.log("OK: login, bibliografie, hash routing, interviu, filtre, teste grilă, notițe și layout mobil.");
} finally {
  await browser.close();
}
