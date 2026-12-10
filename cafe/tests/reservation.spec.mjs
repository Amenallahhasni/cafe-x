/* Smoke test for the /reservation page: validation in 3 languages,
   submit → success screen (no reload), localStorage record with
   status pending, waiter dashboard notification. */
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

// Start clean
await page.goto(`${BASE}/reservation`, { waitUntil: "networkidle" });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: "networkidle" });

const tomorrow = (() => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
})();

// 1. Empty submit → all validation messages, no navigation
await page.$$eval(".reserve-card button[type=submit]", (els) => els[0].click());
await page.waitForTimeout(400);
const errCount = await page.$$eval(".error-note", (els) => els.length);
ok("5 validation errors on empty submit", errCount === 5);
const nameErr = await page.$eval("#res-err-name", (el) => el.textContent);
ok("name error message (en)", nameErr.includes("Please enter your name"));
ok("still on /reservation (no reload)", page.url().endsWith("/reservation"));

// 2. Invalid phone + past date messages
await page.fill('input[name="phone"]', "123");
await page.fill('input[name="date"]', "2020-01-01");
await page.$$eval(".reserve-card button[type=submit]", (els) => els[0].click());
await page.waitForTimeout(400);
const phoneErr = await page.$eval("#res-err-phone", (el) => el.textContent);
ok("phone error", phoneErr.includes("valid phone number"));
const dateErr = await page.$eval("#res-err-date", (el) => el.textContent);
ok("past-date error", dateErr.includes("cannot be in the past"));

// 3. Time out of range
await page.fill('input[name="time"]', "23:45");
await page.$$eval(".reserve-card button[type=submit]", (els) => els[0].click());
await page.waitForTimeout(400);
const timeErr = await page.$eval("#res-err-time", (el) => el.textContent);
ok("time-range error", timeErr.includes("between 07:30 and 22:30"));

// 4. Valid submit → success screen, pending record, waiter notification
await page.fill('input[name="name"]', "Amara K.");
await page.fill('input[name="phone"]', "+234 801 234 5678");
await page.fill('input[name="date"]', tomorrow);
await page.fill('input[name="time"]', "19:30");
await page.selectOption('select[name="guests"]', "4");
await page.fill('textarea[name="note"]', "Window seat please");
await page.$$eval(".reserve-card button[type=submit]", (els) => els[0].click());
await page.waitForTimeout(900);
const successVisible = await page.$(".res-success");
ok("success screen shown", !!successVisible);
const okTitle = await page.$eval(".res-success h3", (el) => el.textContent);
ok("success title", okTitle === "Request received!");
const chip = await page.$eval(".res-success .status-chip", (el) => el.textContent);
ok("pending chip", chip === "Pending confirmation");
const forLine = await page.$eval(".res-for", (el) => el.textContent);
ok("summary shows date/time/guests", /Table for 4 .*19:30/.test(forLine));
ok("no page reload (SPA)", page.url().endsWith("/reservation"));

const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("pc-reservations") || "[]"));
ok("record saved with status pending", saved.length === 1 && saved[0].status === "pending" && saved[0].phone === "+234 801 234 5678" && saved[0].note === "Window seat please");
const notifs = await page.evaluate(() => JSON.parse(localStorage.getItem("pc-notifications") || "[]"));
ok("waiter notification created", notifs.length === 1 && notifs[0].kind === "reservation" && notifs[0].read === false && notifs[0].refId === saved[0].id);

// 5. Waiter dashboard shows the notification (demo login)
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.fill('input[name="email"]', "waiter@project.cafe");
await page.fill('input[name="password"]', "waiter123");
await page.$eval(".auth-card form button", (el) => el.click());
await page.waitForURL("**/waiter", { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(600);
await page.$eval(".bell-btn", (el) => el.click());
await page.waitForTimeout(400);
const notifCard = await page.$(".notif-card");
ok("notifications card on waiter console", !!notifCard);
const notifText = await page.$eval(".notif-list li", (el) => el.textContent).catch(() => "");
ok("notification lists the reservation", notifText.includes("Amara K.") && notifText.includes("19:30"));
const badge = await page.$eval(".notif-badge", (el) => el.textContent).catch(() => "");
ok("unread badge = 1", badge === "1");
await page.$$eval(".notif-card .mini-btn", (els) => els[0].click());
await page.waitForTimeout(400);
const badgeAfter = await page.$(".notif-badge");
ok("badge cleared after mark-all-read", badgeAfter === null);

// 6. French validation messages
await page.evaluate(() => localStorage.setItem("pc-locale", "fr"));
await page.goto(`${BASE}/reservation`, { waitUntil: "networkidle" });
await page.$$eval(".reserve-card button[type=submit]", (els) => els[0].click());
await page.waitForTimeout(400);
const frErr = await page.$eval("#res-err-name", (el) => el.textContent);
ok("French validation message", frErr.includes("Veuillez indiquer votre nom"));
const frTitle = await page.$eval(".reserve-card h3", (el) => el.textContent);
ok("French form title", frTitle === "Réserver une table");

// 7. Arabic RTL + localized labels
await page.evaluate(() => localStorage.setItem("pc-locale", "ar"));
await page.reload({ waitUntil: "networkidle" });
const dir = await page.evaluate(() => document.documentElement.dir);
ok("Arabic dir=rtl", dir === "rtl");
await page.$$eval(".reserve-card button[type=submit]", (els) => els[0].click());
await page.waitForTimeout(400);
const arErr = await page.$eval("#res-err-date", (el) => el.textContent);
ok("Arabic validation message", arErr.includes("يرجى اختيار التاريخ"));
await page.screenshot({ path: "/tmp/res-ar-errors.png" });

console.log(errors.length ? `CONSOLE ERRORS:\n${errors.join("\n")}` : "CONSOLE CLEAN (0 errors)");
if (errors.length) fails++;
console.log(fails === 0 ? "ALL OK" : `${fails} FAILURES`);
await browser.close();
process.exit(fails === 0 ? 0 : 1);
