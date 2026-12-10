/* Smoke test for the ops build: QR entry, cart→order→tracking,
   waiter tables/orders/sheet/bell, print station, admin tabs. */
import { chromium } from "playwright";

const BASE = "http://localhost:3000";
let fails = 0;
const ok = (name, cond) => { console.log(`${cond ? "PASS" : "FAIL"} — ${name}`); if (!cond) fails++; };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));

await page.goto(`${BASE}/t/demo-qr-table-3`, { waitUntil: "networkidle" });
ok("QR entry shows T3", (await page.content()).includes("T3"));

await page.goto(`${BASE}/menu`, { waitUntil: "networkidle" });
await page.click("button:has-text('Add to cart') >> nth=0");
await page.goto(`${BASE}/cart`, { waitUntil: "networkidle" });
ok("table auto-filled from QR", (await page.inputValue("input[name=table]")) === "T3");
await page.click("form.reserve-card .btn-primary >> nth=0");
await page.waitForTimeout(1500);
ok("order placed + code", (await page.content()).includes("Track order"));
await page.click("a:has-text('Track order'), button:has-text('Track order') >> nth=0");
await page.waitForTimeout(1500);
ok("tracking shows 4 steps", (await page.locator(".track-step").count()) >= 4);

// waiter console
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.fill("input[type=email]", "waiter@project.cafe");
await page.fill("input[type=password]", "waiter123");
await page.locator(".btn-primary").click();
await page.waitForURL("**/waiter", { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(1500);
ok("tables grid renders", (await page.locator(".table-block").count()) >= 12);
await page.locator(".table-block").first().click();
ok("bottom sheet opens", (await page.locator(".sheet").count()) === 1);
await page.locator(".sheet .table-block").first().click();
ok("status change closes sheet", (await page.locator(".sheet").count()) === 0);
await page.locator("button.tab:has-text('Orders')").first().click();
await page.waitForTimeout(800);
ok("orders tab lists orders", (await page.locator(".order-card").count()) >= 1);

// print station
await page.goto(`${BASE}/print/st-counter`, { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
ok("print page renders", (await page.content()).includes("Tickets"));

// admin tabs
await page.evaluate(() => localStorage.removeItem("project-cafe-session"));
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.fill("input[type=email]", "admin@project.cafe");
await page.fill("input[type=password]", "admin123");
await page.locator(".btn-primary").click();
await page.waitForURL("**/admin**", { timeout: 8000 }).catch(() => {});
await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
ok("dashboard KPIs", (await page.locator(".kpi").count()) >= 4);
for (const label of ["Orders", "Menu", "Reviews", "Staff", "QR", "Settings"]) {
  const btn = page.locator(`button.tab:has-text('${label}')`);
  if (await btn.count()) { await btn.first().click(); await page.waitForTimeout(900); }
  ok(`admin tab ${label}`, (await page.locator(".card, form.reserve-card").count()) > 0);
}

console.log(errors.length ? `CONSOLE ERRORS:\n${errors.join("\n")}` : "CONSOLE CLEAN");
console.log(fails === 0 ? "ALL OK" : `${fails} FAILURES`);
await browser.close();
process.exit(fails === 0 ? 0 : 1);
