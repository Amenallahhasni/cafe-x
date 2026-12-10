/* Smoke test for the new /menu page: grouped list, sticky chips,
   scroll spy, add-to-cart feedback, floating cart button, i18n + RTL. */
import { chromium } from "playwright";

const BASE = "http://localhost:3000";
const errors = [];
let fails = 0;
const ok = (name, cond) => {
  console.log(`${cond ? "PASS" : "FAIL"} — ${name}`);
  if (!cond) fails++;
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));

await page.goto(`${BASE}/menu`, { waitUntil: "networkidle" });

// 1. Grouped sections exist with category headers
const cats = await page.$$eval(".menu-cat-head h3", (els) => els.map((e) => e.textContent));
ok("three category sections", cats.length === 3 && cats.join("|") === "Coffee|Brunch|Dessert");

const chips = await page.$$eval(".menu-chip", (els) => els.map((e) => e.textContent));
ok("sticky chips match categories", chips.join("|") === "Coffee|Brunch|Dessert");

// 2. Item cards have photo, name, desc, price, diet tags, add button
const cardCount = await page.$$eval(".menu-item", (els) => els.length);
ok("18 item cards rendered", cardCount === 18);
const imgs = await page.$$eval(".menu-item img", (els) => els.filter((i) => i.src.startsWith("https://images.unsplash")).length);
ok("cards have photos", imgs === 18);
const dietPills = await page.$$eval(".diet-tag", (els) => els.length);
ok("dietary tags rendered", dietPills >= 15);
const addBtns = await page.$$eval(".menu-item .add-btn", (els) => els.length);
ok("add-to-cart buttons", addBtns === 18);

// 3. Sticky chips bar actually sticks after scroll
await page.evaluate(() => window.scrollTo({ top: 600 }));
await page.waitForTimeout(600);
const chipTop = await page.$eval(".menu-chips", (el) => el.getBoundingClientRect().top);
ok("chips bar sticky under header", chipTop >= 56 && chipTop <= 62);

// 4. Scroll spy activates later chip near brunch section
const tops = await page.$$eval(".menu-cat", (els) => els.map((e) => e.getBoundingClientRect().top + window.scrollY));
await page.evaluate((y) => window.scrollTo({ top: y }), tops[1] + 40);
await page.waitForTimeout(700);
const activeChip = await page.$eval(".menu-chip.active", (el) => el.textContent);
ok("scroll spy highlights Brunch", activeChip === "Brunch");

// 5. Chip click scrolls to its category
await page.evaluate(() => window.scrollTo({ top: 0 }));
await page.waitForTimeout(400);
await page.$$eval(".menu-chip", (els) => els[2].click());
await page.waitForTimeout(1200);
const activeAfterClick = await page.$eval(".menu-chip.active", (el) => el.textContent);
ok("chip click jumps to Dessert", activeAfterClick === "Dessert");

// 6. Add to cart → floating cart button count updates, navigates to /cart
await page.evaluate(() => window.scrollTo({ top: 0 }));
await page.waitForTimeout(400);
await page.$$eval(".menu-item .add-btn", (els) => els[0].click());
await page.waitForTimeout(200);
const fabCount = await page.$eval(".cart-fab-badge", (el) => el.textContent);
ok("FAB shows count 1", fabCount === "1");
await page.$$eval(".menu-item .add-btn", (els) => els[1].click());
await page.$$eval(".menu-item .add-btn", (els) => els[1].click());
await page.waitForTimeout(200);
const fabCount2 = await page.$eval(".cart-fab-badge", (el) => el.textContent);
ok("FAB shows count 3", fabCount2 === "3");
const addedFeedback = await page.$$eval(".add-btn.added", (els) => els.length);
ok("added feedback visible", addedFeedback >= 1);
await page.$eval(".cart-fab", (el) => el.click());
await page.waitForURL("**/cart");
ok("FAB opens /cart", page.url().endsWith("/cart"));

// 7. i18n: switch to French via localStorage, reload
await page.goto(`${BASE}/menu`, { waitUntil: "domcontentloaded" });
await page.evaluate(() => localStorage.setItem("pc-locale", "fr"));
await page.reload({ waitUntil: "networkidle" });
const frCats = await page.$$eval(".menu-cat-head h3", (els) => els.map((e) => e.textContent));
ok("French categories", frCats.join("|") === "Cafés|Brunch|Desserts");
const frItem = await page.$eval(".menu-item h4", (el) => el.textContent);
ok("French item name", frItem === "Espresso Signature");

// 8. Arabic RTL
await page.evaluate(() => localStorage.setItem("pc-locale", "ar"));
await page.reload({ waitUntil: "networkidle" });
const dir = await page.evaluate(() => document.documentElement.dir);
ok("Arabic sets dir=rtl", dir === "rtl");
const arItem = await page.$eval(".menu-item h4", (el) => el.textContent);
ok("Arabic item name", arItem === "إسبريسو التوقيع");
const fabPos = await page.$eval(".cart-fab", (el) => getComputedStyle(el).right);
ok("FAB flips to left in RTL", parseFloat(fabPos) > 300);

await page.screenshot({ path: "/tmp/menu-ar.png", fullPage: false });

console.log(errors.length ? `CONSOLE ERRORS:\n${errors.join("\n")}` : "CONSOLE CLEAN (0 errors)");
if (errors.length) fails++;
console.log(fails === 0 ? "ALL OK" : `${fails} FAILURES`);
await browser.close();
process.exit(fails === 0 ? 0 : 1);
