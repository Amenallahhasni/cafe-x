"""Verify sticky mobile-first header requirements:
1. Fixed header on every page, logo left
2. Theme toggle light/dark (+ persistence)
3. Language switcher en/fr/ar with full RTL
4. Hamburger opens full-height drawer with required links
5. Touch targets >= 44px
6. A11y: aria labels, aria-expanded, focus trap, Esc to close
"""
import asyncio, json
from playwright.async_api import async_playwright

BASE = "http://localhost:3000"
results = []

def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        page = await browser.new_page(viewport={"width": 390, "height": 844})
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        await page.goto(BASE + "/", wait_until="networkidle")
        await page.wait_for_selector('[data-testid="site-header"]')

        # 1. Header fixed + logo left on every page
        pages = ["/", "/menu", "/reservation", "/location", "/reviews", "/contact", "/about", "/cart", "/login"]
        for p in pages:
            await page.goto(BASE + p, wait_until="domcontentloaded")
            await page.wait_for_selector('[data-testid="site-header"]')
            pos = await page.locator('[data-testid="site-header"]').evaluate("el => getComputedStyle(el).position")
            box = await page.locator(".brand").first.bounding_box()
            check(f"header fixed on {p}", pos == "fixed", f"position={pos}")
            check(f"logo on left on {p}", box and box["x"] < 60, f"x={box and round(box['x'])}")

        # sticky: scroll down, header still at top
        await page.goto(BASE + "/menu", wait_until="networkidle")
        await page.mouse.wheel(0, 600)
        await page.wait_for_timeout(400)
        hy = await page.locator('[data-testid="site-header"]').bounding_box()
        check("header stays visible after scroll", hy and hy["y"] == 0, f"y={hy and hy['y']}")

        logo = (await page.locator(".brand").first.inner_text()).replace(" ", "").replace("\n", "").replace("·", "")
        check("logo text from site.config (PROJECT)", "PROJECT" in logo, logo)

        # 2. Theme toggle
        await page.goto(BASE + "/", wait_until="networkidle")
        theme_btn = page.locator('.nav-right .icon-btn').nth(1)  # lang=0, theme=1, cart is a link
        before = await page.evaluate("document.documentElement.dataset.theme")
        await theme_btn.click()
        await page.wait_for_timeout(600)  # body has a .3s bg transition
        after = await page.evaluate("document.documentElement.dataset.theme")
        check("theme toggles light/dark", before != after, f"{before} -> {after}")
        bg = await page.evaluate("getComputedStyle(document.body).backgroundColor")
        check("dark theme changes body bg", after == "dark" and bg == "rgb(32, 21, 18)", bg)
        await page.reload(wait_until="networkidle")
        persisted = await page.evaluate("document.documentElement.dataset.theme")
        check("theme persists after reload", persisted == "dark", persisted)
        # aria label present
        lbl = await page.locator(".nav-right .icon-btn").nth(1).get_attribute("aria-label")
        check("theme button has aria-label", bool(lbl), lbl)
        await page.locator(".nav-right .icon-btn").nth(1).click()  # back to light

        # 3. Language switcher + RTL
        lang_btn = page.locator(".nav-right .icon-btn").nth(0)
        llabel = await lang_btn.get_attribute("aria-label")
        check("lang button has aria-label", bool(llabel), llabel)
        await lang_btn.click()
        await page.wait_for_selector(".lang-menu")
        langs = await page.locator(".lang-menu button").all_inner_texts()
        joined = " | ".join(langs)
        check("3 languages offered",
              len(langs) == 3 and "English" in joined and "Français" in joined and "العربية" in joined, joined)
        await page.locator(".lang-menu button", has_text="العربية").click()
        await page.wait_for_timeout(700)  # drawer transform transitions between LTR/RTL closed spots
        d = await page.evaluate("document.documentElement.dir")
        lg = await page.evaluate("document.documentElement.lang")
        check("Arabic sets dir=rtl + lang=ar", d == "rtl" and lg == "ar", f"dir={d} lang={lg}")
        tf = await page.locator(".drawer").evaluate("el => getComputedStyle(el).transform")
        tx = float(tf.split(",")[4]) if tf.startswith("matrix") else 0
        check("drawer parked on right side in RTL", tx > 300, f"{tf} (tx={tx})")
        home_lbl = await page.locator(".drawer-links a").first.inner_text()
        check("drawer labels localized (Arabic)", "الرئيسية" in home_lbl, home_lbl)
        await page.locator(".nav-right .icon-btn").nth(0).click()
        await page.locator(".lang-menu button", has_text="English").click()
        await page.wait_for_timeout(700)
        check("back to LTR", await page.evaluate("document.documentElement.dir") == "ltr")

        # 4. Hamburger + drawer
        tog = page.locator(".nav-toggle")
        check("hamburger has aria-label", bool(await tog.get_attribute("aria-label")))
        check("hamburger aria-controls=drawer", (await tog.get_attribute("aria-controls")) == "drawer")
        await tog.click()
        await page.wait_for_timeout(450)
        db = await page.locator(".drawer").bounding_box()
        vh = await page.evaluate("window.innerHeight")
        check("drawer visible & full height", db and db["height"] >= vh - 60, f"h={db and round(db['height'])} vh={vh}")
        tf2 = await page.locator(".drawer").evaluate("el => getComputedStyle(el).transform")
        check("drawer slides in", tf2 in ("none", "matrix(1, 0, 0, 1, 0, 0)"), tf2)
        check("drawer role=dialog aria-modal", (await page.locator(".drawer").get_attribute("aria-modal")) == "true")
        links = await page.locator(".drawer-links a").all_inner_texts()
        all_links = " | ".join(links)
        for r in ["Home", "Reservation", "Location", "Reviews", "Contact us", "About"]:
            check(f'drawer link "{r}"', r in all_links)
        check("hamburger aria-expanded=true", (await tog.get_attribute("aria-expanded")) == "true")
        check("body scroll locked while open", await page.evaluate("document.body.style.overflow") == "hidden")

        # 5. Touch targets >= 44px
        too_small = await page.evaluate("""() => {
          const sel = ['.icon-btn', '.nav-toggle', '.cart-chip', '.drawer-links a', '.brand'];
          const out = [];
          for (const s of sel) {
            document.querySelectorAll(s).forEach(el => {
              const r = el.getBoundingClientRect();
              if (r.width > 0 && (r.width < 44 || r.height < 44))
                out.push(s + ': ' + Math.round(r.width) + 'x' + Math.round(r.height));
            });
          }
          return out;
        }""")
        check("all touch targets >= 44px", len(too_small) == 0, "; ".join(too_small) or "ok")

        # 6. Focus trap + Esc
        await page.keyboard.press("Tab")
        inside = await page.evaluate("document.activeElement && document.activeElement.closest('.drawer') !== null")
        check("focus moves into drawer", inside)
        escaped = False
        for _ in range(25):
            await page.keyboard.press("Tab")
            if not await page.evaluate("document.activeElement && document.activeElement.closest('.drawer') !== null"):
                escaped = True
                break
        check("focus trap keeps Tab inside drawer", not escaped)
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(450)
        check("Esc closes drawer", (await tog.get_attribute("aria-expanded")) == "false")
        fb = await page.evaluate("document.activeElement && document.activeElement.classList.contains('nav-toggle')")
        check("focus returns to hamburger after Esc", fb)

        # backdrop click closes
        await tog.click()
        await page.wait_for_timeout(400)
        await page.locator(".drawer-backdrop").click(position={"x": 380, "y": 400}, force=True)
        await page.wait_for_timeout(400)
        check("backdrop click closes drawer", (await tog.get_attribute("aria-expanded")) == "false")

        # drawer nav works
        await tog.click()
        await page.wait_for_timeout(400)
        await page.locator(".drawer-links a", has_text="Reservation").click()
        await page.wait_for_timeout(500)
        check("drawer link navigates", page.url.endswith("/reservation"), page.url)
        check("drawer closes after nav", (await tog.get_attribute("aria-expanded")) == "false")

        check("zero console errors", len(errors) == 0, " | ".join(errors[:3]))
        await browser.close()

    await asyncio.get_event_loop().run_in_executor(None, report)

def report():
    fail = 0
    for n, ok, d in results:
        if not ok: fail += 1
        print(f"{'PASS' if ok else 'FAIL'}  {n}" + (f"  ({d})" if d else ""))
    print(f"\n{len(results) - fail}/{len(results)} passed")

asyncio.run(main())
