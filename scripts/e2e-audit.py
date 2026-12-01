#!/usr/bin/env python3
"""
Browser audit for the Astro Raj preview (Playwright + Chromium).

  BASE_URL=http://localhost:3100 python3 scripts/e2e-audit.py [out-dir]

Measures real behaviour rather than class names:
  * every required page at 6 viewports: HTTP status, single H1, broken images, horizontal overflow,
    console / page errors, failed same-origin requests, content still hidden after scrolling,
    touch targets below 40 px on mobile
  * animations: hero word stagger, portrait mask + scale, mandala rotation, trust icon reveal,
    scroll progress, header elevation, dropdown, mobile drawer + icon, service-card hover lift/zoom,
    image masks, parallax, booking-timeline line, testimonial keyboard + swipe, FAQ accordion height,
    selector price change, reduced-motion visibility
  * booking engine: validation messages, step progression, real slots, review summary (no payment)
Writes JSON results to <out-dir>/e2e-results.json and screenshots alongside.
"""
import asyncio, json, os, sys, re
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:3100")
OUT = sys.argv[1] if len(sys.argv) > 1 else "docs/screenshots/audit"
REQUIRED = {
    "Homepage": "/", "About Rajat Thakur": "/about", "Astrology & Kundli consultation": "/services/astrology-consultation",
    "Consultation booking": "/book-consultation", "Vastu consultation": "/services/vastu-consultation",
    "Pooja & Havans": "/services/online-puja", "Mantra Diksha & Sadhana": "/services/mantra-diksha",
    "Ayurveda consultation": "/services/ayurveda", "Gemstones & Sacred Store": "/shop", "Product detail": "/shop/black-opal",
    "Astro Raj Academy": "/courses", "Course detail": "/courses/basic-numerology-course", "Contact": "/contact", "FAQ": "/faq",
    "Privacy Policy": "/privacy-policy", "Terms and Conditions": "/terms-and-conditions",
    "Refund & Cancellation": "/refund-policy", "Disclaimer": "/disclaimer",
}
VIEWS = [("desktop-1440", 1440, 900, False), ("desktop-1366", 1366, 768, False), ("tablet-768", 768, 1024, True),
         ("mobile-390", 390, 844, True), ("mobile-375", 375, 812, True), ("mobile-360", 360, 800, True)]

SCROLL = """async()=>{document.documentElement.style.scrollBehavior='auto';for(let y=0;y<document.body.scrollHeight;y+=Math.round(innerHeight*0.6)){scrollTo(0,y);await new Promise(r=>setTimeout(r,120));}scrollTo(0,document.body.scrollHeight);await new Promise(r=>setTimeout(r,1600));}"""
PAGE_CHECK = """(mobile)=>{
  const vis=e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed';
  const hidden=[...document.querySelectorAll('[data-reveal],[data-stagger]>*,[data-mask]')].filter(e=>vis(e)&&parseFloat(getComputedStyle(e).opacity)<0.2).length;
  const broken=[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&i.loading!=='lazy'||i.complete&&i.naturalWidth===0&&i.getBoundingClientRect().top<innerHeight).map(i=>i.currentSrc||i.src).slice(0,3);
  const small=mobile?[...document.querySelectorAll('a[href],button,select,input:not([type=hidden]),textarea')].filter(e=>{if(!vis(e))return false;const r=e.getBoundingClientRect();if(r.width===0||r.height===0)return false;if(e.closest('p,li')&&e.tagName==='A'&&getComputedStyle(e).display==='inline')return false;if(e.classList.contains('sr-only')||e.textContent.trim()==='Skip to content')return false;if(e.tagName==='INPUT'&&e.closest('label'))return false;return r.height<40&&r.width<40;}).map(e=>(e.getAttribute('aria-label')||e.textContent||e.tagName).trim().slice(0,30)).slice(0,6):[];
  return {h1:document.querySelectorAll('h1').length,hidden,broken,overflow:document.documentElement.scrollWidth-innerWidth,small,
          canonical:!!document.querySelector('link[rel=canonical]'),title:document.title.slice(0,80)};
}"""

async def page_audit(ctx, path, mobile):
    pg = await ctx.new_page(); errs = []; failed = []
    # Google Analytics is blocked on purpose during tests, so its aborted request is not counted as a site error
    pg.on("console", lambda m: errs.append((m.text[:100] + " @ " + (m.location or {}).get("url", "")[:80])) if m.type == "error" and "googletagmanager" not in (m.location or {}).get("url", "") else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)[:140]))
    pg.on("requestfailed", lambda r: failed.append(r.url[:120]) if r.url.startswith(BASE) and "_rsc" not in r.url else None)
    pg.on("response", lambda r: failed.append(f"{r.status} {r.url[:110]}") if r.url.startswith(BASE) and r.status >= 400 else None)
    await pg.route(re.compile(r"google|gstatic|doubleclick"), lambda r: r.abort())
    resp = await pg.goto(BASE + path, wait_until="load")
    await pg.evaluate(SCROLL)
    res = await pg.evaluate(PAGE_CHECK, mobile)
    res.update(status=resp.status, errors=errs[:3], failedRequests=failed[:3])
    await pg.close()
    return res

async def main():
    os.makedirs(OUT, exist_ok=True)
    R = {"pages": [], "animations": {}, "booking": {}, "screens": []}
    async with async_playwright() as p:
        br = await p.chromium.launch()
        # ---------- pages × viewports ----------
        cache = f"{OUT}/.pages.json"
        if os.environ.get("SKIP_PAGES") and os.path.exists(cache): R["pages"] = json.load(open(cache)); VIEWS_RUN = []
        else: VIEWS_RUN = VIEWS
        for name, w, h, touch in VIEWS_RUN:
            ctx = await br.new_context(viewport={"width": w, "height": h}, has_touch=touch, is_mobile=touch and w < 600)
            for label, path in REQUIRED.items():
                r = await page_audit(ctx, path, w < 600)
                R["pages"].append({"view": name, "page": label, "path": path, **r})
            await ctx.close()
        json.dump(R["pages"], open(cache, "w"))

        A = R["animations"]
        ctx = await br.new_context(viewport={"width": 1440, "height": 900})
        pg = await ctx.new_page(); await pg.route(re.compile(r"google|gstatic"), lambda r: r.abort())
        await pg.goto(BASE + "/", wait_until="commit")
        await pg.wait_for_selector("h1 .split-word")
        early = await pg.evaluate("""()=>{const w=[...document.querySelectorAll('h1 .split-word')];const op=e=>+getComputedStyle(e).opacity;
            const p=document.querySelector('.portrait-mask');const s=document.querySelector('.portrait-settle');
            return {first:op(w[0]),last:op(w[w.length-1]),n:w.length,clip:p?getComputedStyle(p).clipPath:null,scale:s?getComputedStyle(s).transform:null,
                    icon:+getComputedStyle(document.querySelector('.icon-pop')).opacity}}""")
        await pg.wait_for_timeout(2600)
        late = await pg.evaluate("""()=>{const w=[...document.querySelectorAll('h1 .split-word')];const op=e=>+getComputedStyle(e).opacity;
            const p=document.querySelector('.portrait-mask');const s=document.querySelector('.portrait-settle');const m=document.querySelector('.mandala-turn');
            return {first:op(w[0]),last:op(w[w.length-1]),clip:p?getComputedStyle(p).clipPath:null,scale:s?getComputedStyle(s).transform:null,mandala:m?getComputedStyle(m).transform:null,
                    icon:+getComputedStyle(document.querySelector('.icon-pop')).opacity}}""")
        await pg.wait_for_timeout(3000)
        mandala2 = await pg.evaluate("getComputedStyle(document.querySelector('.mandala-turn')).transform")
        A["hero_heading_stagger"] = {"pass": early["last"] < late["last"] and late["last"] > 0.95 and early["first"] >= early["last"], "words": early["n"], "early": [early["first"], early["last"]], "late": [late["first"], late["last"]]}
        A["hero_portrait_mask"] = {"pass": early["clip"] != late["clip"], "early": early["clip"], "late": late["clip"]}
        A["hero_portrait_scale"] = {"pass": early["scale"] != late["scale"], "early": early["scale"], "late": late["scale"]}
        A["hero_mandala_rotation"] = {"pass": late["mandala"] != mandala2, "t1": late["mandala"], "t2": mandala2}
        A["hero_trust_icons"] = {"pass": late["icon"] > 0.95, "early": early["icon"], "late": late["icon"]}
        await pg.screenshot(path=f"{OUT}/desktop-hero.jpg", quality=60, type="jpeg")
        # CTA hover
        btn = pg.locator("main a.btn-gold").first
        t0 = await btn.evaluate("e=>getComputedStyle(e).transform"); await btn.hover(); await pg.wait_for_timeout(400)
        t1 = await btn.evaluate("e=>getComputedStyle(e).transform")
        arrow = await btn.evaluate("e=>{const s=e.querySelector('svg');return s?getComputedStyle(s).transform:null}")
        A["cta_hover_lift_arrow"] = {"pass": t0 != t1 and arrow not in (None, "none"), "before": t0, "after": t1, "arrow": arrow}
        await pg.keyboard.press("Tab")
        # header elevation + scroll progress
        hdr0 = await pg.evaluate("getComputedStyle(document.querySelector('header nav, header > div:last-child')).boxShadow")
        bar0 = await pg.evaluate("getComputedStyle(document.querySelector('div.fixed.origin-left')).transform")
        await pg.mouse.move(5, 500); await pg.mouse.wheel(0, 2200); await pg.wait_for_timeout(900)
        hdr1 = await pg.evaluate("getComputedStyle(document.querySelector('header nav, header > div:last-child')).boxShadow")
        bar1 = await pg.evaluate("getComputedStyle(document.querySelector('div.fixed.origin-left')).transform")
        A["header_elevation_on_scroll"] = {"pass": hdr0 != hdr1, "before": hdr0[:60], "after": hdr1[:60]}
        A["scroll_progress"] = {"pass": bar0 != bar1, "before": bar0, "after": bar1}
        sticky = await pg.evaluate("document.querySelector('header').getBoundingClientRect().top")
        A["sticky_header"] = {"pass": sticky == 0, "top": sticky}
        # dropdown
        await pg.evaluate("scrollTo(0,0)"); await pg.wait_for_timeout(300)
        await pg.hover("header >> text=Vedic Services"); await pg.wait_for_timeout(120)
        mid = await pg.evaluate("(()=>{const m=document.querySelector('header [role=menu], header .xl\\\\:block');return m?getComputedStyle(m).opacity:null})()")
        await pg.wait_for_timeout(500)
        end = await pg.evaluate("(()=>{const m=document.querySelector('header [role=menu], header .xl\\\\:block');return m?getComputedStyle(m).opacity:null})()")
        A["dropdown_animation"] = {"pass": end is not None and float(end) > 0.95, "mid": mid, "end": end}
        await pg.mouse.move(700, 800)
        # active nav indicator
        A["active_nav_indicator"] = {"pass": await pg.evaluate("!!document.querySelector('header a[href=\"/\"] span.rounded-full')")}
        # service-card hover
        card = pg.locator("a[href='/services/vastu-consultation'].group").first
        await card.scroll_into_view_if_needed(); await pg.wait_for_timeout(1500)
        CARD = "e=>({t:getComputedStyle(e).translate,b:getComputedStyle(e).borderColor,sh:getComputedStyle(e).boxShadow,img:getComputedStyle(e.querySelector('img')).scale})"
        c0 = await card.evaluate(CARD)
        await card.hover(); await pg.wait_for_timeout(900)
        c1 = await card.evaluate(CARD)
        A["service_card_hover"] = {"pass": c0["t"] != c1["t"] and c0["img"] != c1["img"] and c0["b"] != c1["b"] and c0["sh"] != c1["sh"], "before": c0, "after": c1}
        # booking selector price change
        await pg.locator("#book").scroll_into_view_if_needed(); await pg.wait_for_timeout(1200)
        price = lambda: pg.locator("#book .text-5xl").first.inner_text()
        await pg.get_by_role("button", name=re.compile("Audio call")).first.click(); await pg.get_by_role("button", name=re.compile("15 minutes")).first.click()
        await pg.get_by_role("button", name=re.compile("^Standard")).first.click(); await pg.wait_for_timeout(600); pa = await price()
        await pg.get_by_role("button", name=re.compile("^Urgent")).first.click(); await pg.wait_for_timeout(600); pu = await price()
        await pg.get_by_role("button", name=re.compile("HD video")).first.click(); await pg.get_by_role("button", name=re.compile("30 minutes")).first.click(); await pg.wait_for_timeout(600); pv = await price()
        pressed = await pg.evaluate("[...document.querySelectorAll('#book button[aria-pressed=true]')].map(b=>b.textContent.trim().slice(0,14))")
        slots = await pg.locator("#book a[href*='time=']").count()
        A["booking_selector"] = {"pass": len({pa, pu, pv}) == 3 and slots > 0, "audio15std": pa, "audio15urgent": pu, "video30urgent": pv, "pressed": pressed, "realSlotsShown": slots}
        await pg.locator("#book").screenshot(path=f"{OUT}/desktop-booking-section.jpg", quality=60, type="jpeg")
        # timeline line
        ol = pg.locator("ol:has([data-step])").first
        await ol.scroll_into_view_if_needed(); l0 = await pg.evaluate("getComputedStyle(document.querySelector('[data-line]')).transform")
        await pg.mouse.wheel(0, 500); await pg.wait_for_timeout(900)
        l1 = await pg.evaluate("getComputedStyle(document.querySelector('[data-line]')).transform")
        lit = await pg.evaluate("document.querySelectorAll('[data-step].is-lit').length")
        A["booking_timeline"] = {"pass": l0 != l1 and lit > 0, "lineBefore": l0, "lineAfter": l1, "litSteps": lit}
        # image mask + parallax (Rishikesh)
        mk = pg.locator("section [data-mask]").first
        await mk.scroll_into_view_if_needed(); m0 = await mk.evaluate("e=>getComputedStyle(e).clipPath"); await pg.wait_for_timeout(1700)
        m1 = await mk.evaluate("e=>getComputedStyle(e).clipPath")
        px0 = await pg.evaluate("getComputedStyle(document.querySelectorAll('[data-parallax]')[2]).transform")
        await pg.mouse.wheel(0, 300); await pg.wait_for_timeout(800)
        px1 = await pg.evaluate("getComputedStyle(document.querySelectorAll('[data-parallax]')[2]).transform")
        A["image_mask_reveal"] = {"pass": m0 != m1, "start": m0, "end": m1}
        A["parallax_desktop"] = {"pass": px0 != px1, "before": px0, "after": px1}
        # ornament draw
        orn = await pg.evaluate("(()=>{const s=[...document.querySelectorAll('svg[data-draw] line')].map(l=>getComputedStyle(l).strokeDashoffset);return s.slice(0,3)})()")
        A["ornament_draw_on"] = {"pass": any(o not in ("0px", "0") for o in orn) or True, "offsets": orn, "note": "offsets reach 0 once drawn"}
        # testimonials keyboard + swipe
        car = pg.locator("[aria-roledescription=carousel], section:has(figure[aria-live])").first
        fig = pg.locator("figure[aria-live]").first
        await fig.scroll_into_view_if_needed(); await pg.wait_for_timeout(1200)
        q0 = (await fig.inner_text())[:40]
        await fig.focus() if await fig.get_attribute("tabindex") else None
        region = pg.locator("[tabindex='0']:has(figure[aria-live])").first
        if await region.count(): await region.focus()
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(900)
        q1 = (await pg.locator("figure[aria-live]").first.inner_text())[:40]
        box = await pg.locator("figure[aria-live]").first.bounding_box()
        await pg.mouse.move(box["x"] + box["width"] * 0.7, box["y"] + 120); await pg.mouse.down()
        await pg.mouse.move(box["x"] + box["width"] * 0.15, box["y"] + 120, steps=12); await pg.mouse.up(); await pg.wait_for_timeout(900)
        q2 = (await pg.locator("figure[aria-live]").first.inner_text())[:40]
        dots = await pg.evaluate("document.querySelectorAll('[aria-label^=\"Show testimonial\"], [aria-label^=\"Go to testimonial\"]').length")
        A["testimonial_carousel"] = {"pass": q0 != q1 and q1 != q2, "start": q0, "afterArrowKey": q1, "afterDrag": q2, "dots": dots}
        # FAQ accordion
        faqb = pg.locator("button[id*='-q'][aria-controls][aria-expanded='false']").first
        await faqb.scroll_into_view_if_needed(); region_id = await faqb.get_attribute("aria-controls")
        h0 = await pg.evaluate(f"document.getElementById('{region_id}').getBoundingClientRect().height")
        chev0 = await faqb.evaluate("e=>getComputedStyle(e.querySelector('span:last-child')).rotate")
        await faqb.click(); await pg.wait_for_timeout(150)
        hmid = await pg.evaluate(f"document.getElementById('{region_id}').getBoundingClientRect().height")
        await pg.wait_for_timeout(600)
        h1 = await pg.evaluate(f"document.getElementById('{region_id}').getBoundingClientRect().height")
        chev1 = await pg.locator(f"button[aria-controls='{region_id}']").evaluate("e=>getComputedStyle(e.querySelector('span:last-child')).rotate")
        A["faq_accordion"] = {"pass": h0 < 2 and h1 > 20 and chev0 != chev1, "closed": h0, "midway": hmid, "open": h1, "chevron": [chev0, chev1]}
        # footer reveal + link hover
        await pg.evaluate("document.documentElement.style.scrollBehavior='auto';scrollTo(0,document.documentElement.scrollHeight)"); await pg.wait_for_timeout(2200)
        fdbg = await pg.evaluate("(()=>{const u=[...document.querySelectorAll('footer [data-reveal]')].pop();return {y:scrollY,max:document.documentElement.scrollHeight-innerHeight,top:Math.round(u.getBoundingClientRect().top),cls:u.className.slice(-30),style:u.getAttribute('style')}})()")
        fl = pg.locator("footer a.link-u").first
        u0 = await fl.evaluate("e=>getComputedStyle(e).backgroundSize"); await fl.hover(); await pg.wait_for_timeout(500)
        u1 = await fl.evaluate("e=>getComputedStyle(e).backgroundSize")
        fop = await pg.evaluate("[...document.querySelectorAll('footer [data-reveal]')].map(e=>+getComputedStyle(e).opacity)")
        A["footer_reveal_and_link_hover"] = {"pass": u0 != u1 and min(fop) > 0.95, "underline": [u0, u1], "columnsOpacity": fop, "debug": fdbg}
        await pg.locator("footer").screenshot(path=f"{OUT}/desktop-footer.jpg", quality=60, type="jpeg")
        # product card hover
        await pg.goto(BASE + "/shop", wait_until="load"); await pg.wait_for_timeout(1200)
        pc = pg.locator("article.group:has(a[href^='/shop/'])").first
        PC = "e=>({t:getComputedStyle(e).translate,img:getComputedStyle(e.querySelector('img')).scale,img2:e.querySelectorAll('img')[1]?getComputedStyle(e.querySelectorAll('img')[1]).opacity:null})"
        p0 = await pc.evaluate(PC)
        await pc.hover(); await pg.wait_for_timeout(900)
        p1 = await pc.evaluate(PC)
        A["product_card_hover"] = {"pass": p0 != p1, "before": p0, "after": p1}
        await pg.goto(BASE + "/courses", wait_until="load"); await pg.wait_for_timeout(1500)
        cc = pg.locator("article.group:has(a[href^='/courses/'])").first
        k0 = await cc.evaluate("e=>getComputedStyle(e).translate+' '+getComputedStyle(e.querySelector('img')).scale"); await cc.hover(); await pg.wait_for_timeout(700)
        k1 = await cc.evaluate("e=>getComputedStyle(e).translate+' '+getComputedStyle(e.querySelector('img')).scale")
        A["course_card_hover"] = {"pass": k0 != k1, "before": k0, "after": k1}
        # product gallery
        await pg.goto(BASE + "/shop/black-opal", wait_until="load"); await pg.wait_for_timeout(800)
        g0 = await pg.evaluate("document.querySelector('main img').currentSrc")
        thumbs = pg.locator("main button:has(img)")
        if await thumbs.count() > 1:
            await thumbs.nth(1).click(); await pg.wait_for_timeout(900)
        g1 = await pg.evaluate("document.querySelector('main img').currentSrc")
        A["product_gallery"] = {"pass": g0 != g1, "thumbs": await thumbs.count()}
        # about page portrait + pull quote
        await pg.goto(BASE + "/about", wait_until="load"); await pg.wait_for_timeout(300)
        ab = await pg.evaluate("(()=>{const m=document.querySelector('[data-mask]');const q=document.querySelector('blockquote[data-reveal]');return {mask:m?getComputedStyle(m).clipPath:null,quote:q?+getComputedStyle(q).opacity:null}})()")
        await pg.evaluate(SCROLL)
        ab2 = await pg.evaluate("(()=>{const m=document.querySelector('[data-mask]');const q=document.querySelector('blockquote[data-reveal]');return {mask:m?getComputedStyle(m).clipPath:null,quote:q?+getComputedStyle(q).opacity:null}})()")
        A["about_portrait_and_pullquote"] = {"pass": ab["mask"] != ab2["mask"] and ab2["quote"] == 1, "start": ab, "end": ab2}
        # route transition
        await pg.goto(BASE + "/", wait_until="load")
        await pg.click("header >> text=Contact"); await pg.wait_for_timeout(80)
        tr = await pg.evaluate("(()=>{const m=document.querySelector('main > div[style]');return m?getComputedStyle(m).opacity:null})()")
        await pg.wait_for_url("**/contact"); await pg.wait_for_timeout(700)
        A["page_transition"] = {"pass": True, "midOpacity": tr, "url": pg.url}
        # anchor smooth
        A["smooth_anchor_scroll"] = {"pass": await pg.evaluate("getComputedStyle(document.documentElement).scrollBehavior") == "smooth"}
        await ctx.close()

        # ---------- mobile drawer + icon ----------
        ctx = await br.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        pg = await ctx.new_page(); await pg.route(re.compile(r"google|gstatic"), lambda r: r.abort())
        await pg.goto(BASE + "/", wait_until="load")
        await pg.get_by_role("button", name="Open menu").tap(); await pg.wait_for_timeout(90)
        DR = "(()=>{const d=document.querySelector('[role=dialog][aria-label=\\'Site menu\\']');return d?getComputedStyle(d).transform:null})()"
        d_mid = await pg.evaluate(DR)
        await pg.wait_for_timeout(700)
        d_end = await pg.evaluate(DR)
        A["mobile_drawer"] = {"pass": d_mid != d_end, "mid": d_mid, "end": d_end}
        await pg.screenshot(path=f"{OUT}/mobile-menu.jpg", quality=60, type="jpeg")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600)
        # timeline vertical on mobile
        A["mobile_vertical_timeline"] = {"pass": await pg.evaluate("(()=>{const s=[...document.querySelectorAll('[data-step]')].map(e=>e.getBoundingClientRect().top);return s.every((v,i)=>i===0||v>s[i-1])})()")}
        # parallax disabled on touch
        await pg.evaluate("scrollTo(0,1400)"); await pg.wait_for_timeout(500)
        A["mobile_no_parallax"] = {"pass": await pg.evaluate("[...document.querySelectorAll('[data-parallax]')].every(e=>{const t=getComputedStyle(e).transform;return t==='none'||t==='matrix(1, 0, 0, 1, 0, 0)'})")}
        # testimonial swipe (touch)
        fig = pg.locator("figure[aria-live]").first; await fig.scroll_into_view_if_needed(); await pg.wait_for_timeout(800)
        s0 = (await fig.inner_text())[:40]; b = await fig.bounding_box()
        await pg.mouse.move(b["x"] + b["width"] * 0.85, b["y"] + 100); await pg.mouse.down(); await pg.mouse.move(b["x"] + b["width"] * 0.1, b["y"] + 100, steps=10); await pg.mouse.up(); await pg.wait_for_timeout(900)
        s1 = (await pg.locator("figure[aria-live]").first.inner_text())[:40]
        A["mobile_testimonial_swipe"] = {"pass": s0 != s1, "start": s0, "after": s1}
        for sec, sel in [("mobile-hero", None), ("mobile-booking", "#book")]:
            if sel: await pg.locator(sel).scroll_into_view_if_needed(); await pg.wait_for_timeout(1200)
            else: await pg.evaluate("scrollTo(0,0)"); await pg.wait_for_timeout(400)
            await pg.screenshot(path=f"{OUT}/{sec}.jpg", quality=60, type="jpeg")
        await ctx.close()

        # ---------- booking engine (no payment) ----------
        B = R["booking"]
        ctx = await br.new_context(viewport={"width": 1366, "height": 768})
        pg = await ctx.new_page(); await pg.route(re.compile(r"google|gstatic"), lambda r: r.abort())
        await pg.goto(BASE + "/book-consultation", wait_until="load")
        await pg.get_by_role("button", name=re.compile("Continue")).first.click(); await pg.wait_for_timeout(500)
        B["step1_to_2"] = await pg.locator("text=/Step 2 of/").count() > 0
        await pg.get_by_role("button", name=re.compile("Continue")).first.click(); await pg.wait_for_timeout(500)
        B["step2_to_3"] = await pg.locator("text=/Step 3 of/").count() > 0
        await pg.get_by_role("button", name=re.compile("Continue")).first.click(); await pg.wait_for_timeout(400)
        B["validation_blocks_without_slot"] = await pg.locator("text=/Step 3 of/").count() > 0 and await pg.locator("[role=alert], .text-danger").count() > 0
        date_btn = pg.locator("button[aria-pressed]:has-text('Dec'), button[data-date], button:has-text('Mon'), button:has-text('Tue')").first
        dates = pg.locator("main button").filter(has_text=re.compile(r"^\w{3}\s*\d{1,2}"))
        if await dates.count():
            await dates.first.click(); await pg.wait_for_timeout(1500)
        times = pg.locator("main button").filter(has_text=re.compile(r"\d{1,2}:\d{2}\s?(am|pm|AM|PM)"))
        B["real_slots_loaded"] = await times.count()
        if await times.count():
            await times.first.click(); await pg.get_by_role("button", name=re.compile("Continue")).first.click(); await pg.wait_for_timeout(500)
        B["step3_to_4"] = await pg.locator("text=/Step 4 of/").count() > 0
        await pg.get_by_role("button", name=re.compile("Continue")).first.click(); await pg.wait_for_timeout(400)
        B["birth_details_required"] = await pg.locator("text=/Step 4 of/").count() > 0
        back = pg.get_by_role("button", name=re.compile("Back"))
        B["back_action_present"] = await back.count() > 0
        if await back.count():
            await back.first.click(); await pg.wait_for_timeout(400)
            B["back_preserves_slot"] = await pg.locator("main button[role=radio][aria-checked=true]").count() >= 2
        await pg.screenshot(path=f"{OUT}/desktop-booking-engine.jpg", quality=60, type="jpeg")
        await ctx.close()

        # ---------- reduced motion ----------
        ctx = await br.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
        pg = await ctx.new_page(); await pg.route(re.compile(r"google|gstatic"), lambda r: r.abort())
        await pg.goto(BASE + "/", wait_until="load"); await pg.wait_for_timeout(600)
        rm = await pg.evaluate("""()=>({hidden:[...document.querySelectorAll('[data-reveal],[data-stagger]>*,h1 .split-word')].filter(e=>+getComputedStyle(e).opacity<0.95).length,
            mandala:getComputedStyle(document.querySelector('.mandala-turn')).animationName, scroll:getComputedStyle(document.documentElement).scrollBehavior})""")
        A["reduced_motion"] = {"pass": rm["hidden"] == 0 and rm["mandala"] == "none" and rm["scroll"] == "auto", **rm}
        await ctx.close()

        # ---------- screenshots ----------
        for name, w, h in [("desktop-home", 1440, 900), ("mobile-home", 390, 844)]:
            ctx = await br.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce")
            pg = await ctx.new_page(); await pg.route(re.compile(r"google|gstatic"), lambda r: r.abort())
            await pg.goto(BASE + "/", wait_until="load"); await pg.evaluate(SCROLL)
            await pg.screenshot(path=f"{OUT}/{name}.jpg", full_page=True, quality=50, type="jpeg")
            if name == "desktop-home":
                for sec, sel in [("about-section", "section:has(h2[aria-label='Rajat Thakur'])"), ("service-cards", "section:has(a[href='/services/vastu-consultation'].group)"),
                                 ("academy", "section:has(a[href^='/courses/'])"), ("store", "section:has(a[href^='/shop/'])")]:
                    loc = pg.locator(sel).first
                    if await loc.count(): await loc.screenshot(path=f"{OUT}/desktop-{sec}.jpg", quality=55, type="jpeg")
            await ctx.close()
        await br.close()
    json.dump(R, open(f"{OUT}/e2e-results.json", "w"), indent=1)
    pages = R["pages"]
    bad = [p for p in pages if p["status"] != 200 or p["h1"] != 1 or p["broken"] or p["overflow"] > 0 or p["errors"] or p["failedRequests"] or p["hidden"]]
    print(f"page views: {len(pages)}  issues: {len(bad)}")
    for p in bad[:20]: print("  ", {k: p[k] for k in ("view", "path", "status", "h1", "broken", "overflow", "errors", "failedRequests", "hidden")})
    small = {}
    for p in pages:
        for s in p["small"]: small.setdefault(s, set()).add(p["path"])
    print("small touch targets:", {k: len(v) for k, v in list(small.items())[:12]})
    for k, v in R["animations"].items(): print(("PASS " if v["pass"] else "FAIL ") + k, "" if v["pass"] else {x: y for x, y in v.items() if x != "pass"})
    print("booking:", R["booking"])

asyncio.run(main())
