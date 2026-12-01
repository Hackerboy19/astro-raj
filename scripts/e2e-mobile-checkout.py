#!/usr/bin/env python3
"""Mobile (390×844, touch) checkout journeys against a local build with the mock gateway: no real payments.
Checks each purchase form renders, validates, shows the optional (unticked) consent boxes and starts a server-side checkout."""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
B = os.environ.get("BASE_URL", "http://localhost:3100"); OUT = sys.argv[1] if len(sys.argv) > 1 else "docs/screenshots/monetisation"
async def main():
    R = {}
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
        await pg.route(re.compile(r"google|gstatic|checkout\.razorpay"), lambda r: r.abort())
        # Store: product → cart → checkout
        await pg.goto(B + "/shop/black-opal", wait_until="load")
        await pg.get_by_role("button", name=re.compile("Add to cart", re.I)).first.tap(); await pg.wait_for_timeout(500)
        await pg.goto(B + "/checkout", wait_until="load"); await pg.wait_for_timeout(1200)
        boxes = pg.locator("fieldset input[type=checkbox]")
        R["checkout_optin_boxes"] = await boxes.count()
        R["checkout_optin_unticked"] = all([not await boxes.nth(i).is_checked() for i in range(await boxes.count())])
        btn = pg.get_by_role("button", name=re.compile("Pay|Place order", re.I)).first
        await btn.tap(); await pg.wait_for_timeout(700)
        R["checkout_validation_shown"] = await pg.locator("[role=alert], .text-danger").count() > 0
        R["checkout_overflow"] = await pg.evaluate("document.documentElement.scrollWidth - innerWidth")
        await pg.screenshot(path=f"{OUT}/mobile-checkout.jpg", full_page=True, quality=55, type="jpeg")
        # Fill and submit: the server must create a Razorpay order (mock) and try to open checkout
        for k, val in [("name", "Mobile Tester"), ("email", "mobile-tester@example.com"), ("phone", "+91 98765 43210"), ("line1", "1 Test Road"), ("city", "Rishikesh"), ("state", "Uttarakhand"), ("postalCode", "249137"), ("country", "India")]:
            loc = pg.locator(f"#co-{k}")
            if await loc.count(): await loc.fill(val)
        terms = pg.locator("label:has-text('I agree') input[type=checkbox]").first
        if await terms.count(): await terms.check()
        async with pg.expect_response(lambda r: "/api/orders" in r.url and r.request.method == "POST" and "quote" not in r.url, timeout=8000) as resp:
            await btn.tap()
        rr = await resp.value
        R["checkout_order_created"] = rr.status
        await pg.wait_for_timeout(800)
        R["checkout_message_after_gateway_blocked"] = (await pg.locator("[role=alert]").all_inner_texts())[:1]
        # Booking engine on mobile
        await pg.goto(B + "/book-consultation", wait_until="load")
        R["booking_overflow"] = await pg.evaluate("document.documentElement.scrollWidth - innerWidth")
        await pg.get_by_role("button", name=re.compile("Continue")).first.tap(); await pg.wait_for_timeout(400)
        await pg.get_by_role("button", name=re.compile("Continue")).first.tap(); await pg.wait_for_timeout(400)
        dates = pg.locator("main button").filter(has_text=re.compile(r"^\w{3}\s*\d{1,2}"))
        if await dates.count(): await dates.first.tap(); await pg.wait_for_timeout(1500)
        times = pg.locator("main button").filter(has_text=re.compile(r"\d{1,2}:\d{2}\s?(am|pm|AM|PM)"))
        R["booking_real_slots_mobile"] = await times.count()
        if await times.count():
            await times.first.tap(); await pg.get_by_role("button", name=re.compile("Continue")).first.tap(); await pg.wait_for_timeout(500)
        R["booking_reached_details_step"] = await pg.locator("text=/Step 4 of/").count() > 0
        await pg.screenshot(path=f"{OUT}/mobile-booking-details.jpg", full_page=False, quality=55, type="jpeg")
        # Reports catalogue
        await pg.goto(B + "/reports", wait_until="load")
        R["reports_overflow"] = await pg.evaluate("document.documentElement.scrollWidth - innerWidth")
        await pg.screenshot(path=f"{OUT}/mobile-reports.jpg", full_page=False, quality=55, type="jpeg")
        # Account sign-in page
        await pg.goto(B + "/account", wait_until="load")
        R["account_login_form"] = await pg.locator("input[type=email]").count() > 0
        R["page_errors"] = errs[:3]
        await br.close()
    print(json.dumps(R, indent=1))
asyncio.run(main())
