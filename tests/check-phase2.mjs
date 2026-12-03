// Эхлээд node server.js ажиллуулна. Playwright нь зөвхөн браузерын шалгалтад хэрэгтэй.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const base = "http://127.0.0.1:8000";
const root = resolve(import.meta.dirname, "..");
const evidence = resolve(root, "docs/evidence");
const save = process.argv.includes("--evidence");
const report = [];
function done(name) {
  report.push(name);
  console.log("PASS", name);
}

async function http(
  path,
  method,
  status,
  body,
  type = "application/json",
  extra = {},
) {
  const response = await fetch(base + path, {
    method,
    body,
    headers: { "Content-Type": type, ...extra },
  });
  assert.equal(response.status, status, method + " " + path);
  return response;
}
const endpoint = "/api/feedback";
const good = JSON.stringify({ name: "Демо", message: "Жишиг санал." });
assert.equal(
  (await (await http(endpoint, "POST", 200, good)).json()).saved,
  false,
);
await http(endpoint, "POST", 400, "{");
await http(endpoint, "POST", 400, JSON.stringify({ name: 2, message: true }));
await http(endpoint, "POST", 413, "x".repeat(8300));
await http(endpoint, "POST", 415, good, "text/plain");
await http(endpoint, "GET", 405);
await http("/api/missing", "POST", 404, good);
await http("/index.html", "PUT", 405);
for (const folder of ["/", "/services/", "/booking/", "/menu/", "/visit/"])
  await http(folder, "GET", 200);
await http("/fragments/news-notice.html", "GET", 200);
for (const file of ["/audio/demo-melody.wav", "/media/shimiin%20arhi.mp4"]) {
  const head = await http(file, "HEAD", 200);
  assert.equal(
    head.headers.get("content-type"),
    file.endsWith(".wav") ? "audio/wav" : "video/mp4",
  );
  const size = Number(head.headers.get("content-length"));
  const slice = await http(file, "GET", 206, undefined, "text/plain", {
    Range: "bytes=2-9",
  });
  assert.equal(slice.headers.get("content-range"), "bytes 2-9/" + size);
  assert.equal((await slice.arrayBuffer()).byteLength, 8);
  await http(file, "GET", 416, undefined, "text/plain", {
    Range: "bytes=" + size + "-",
  });
}
done("HTTP 200/206/400/404/405/413/415/416, HEAD, MIME, saved:false");
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : { channel: "chrome" },
);
try {
  const ctx = await browser.newContext({
    locale: "mn-MN",
    timezoneId: "Asia/Ulaanbaatar",
    viewport: { width: 1280, height: 900 },
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [],
    bad = [],
    matrix = [];
  page.on("pageerror", (e) => errors.push(e.message));
  function badResponse(res) {
    if (res.status() >= 400) bad.push(res.status() + " " + res.url());
  }
  page.on("response", badResponse);
  const l = (s) => page.locator(s).first();
  const click = (s) => l(s).click();
  const fill = (s, value) => l(s).fill(value);
  const select = (s, v) => l(s).selectOption(v);
  const content = (s) => l(s).innerText();
  const go = (path) =>
    page.goto(base + "/" + path, { waitUntil: "networkidle" });
  async function state(sel, expected) {
    await page.waitForFunction(
      ([s, v]) => document.querySelector(s)?.dataset.state === v,
      [sel, expected],
    );
  }
  async function snap(name, sel) {
    if (!save) return;
    mkdirSync(evidence, { recursive: true });
    if (sel)
      await l(sel).evaluate((e) =>
        e.scrollIntoView({ block: "center", behavior: "instant" }),
      );
    await page.screenshot({
      path: resolve(evidence, name + ".jpg"),
      type: "jpeg",
      quality: 73,
    });
  }
  const pages = ["", "booking", "menu", "services", "visit"].flatMap((dir) =>
    readdirSync(resolve(root, dir))
      .filter((n) => n.endsWith(".html"))
      .map((n) => [dir, n].filter(Boolean).join("/")),
  );
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of pages) {
      const response = await page.goto(base + "/" + path, {
        waitUntil: "load",
      });
      assert.equal(response.status(), 200);
      if (path === "menu/index.html") await state("#data-status", "success");
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          [...document.images].map((im) => {
            im.loading = "eager";
            return im.decode().catch(() => {});
          }),
        );
      });
      const metrics = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth,
        broken: [...document.images].filter((im) => !im.naturalWidth).length,
        navOverlap: [
          ...document.querySelectorAll("header nav,.team-shortcuts"),
        ].some((nav) => {
          const rects = [...nav.querySelectorAll("a")]
            .map((a) => a.getBoundingClientRect())
            .filter((r) => r.width && r.height);
          return rects.some((a, i) =>
            rects
              .slice(i + 1)
              .some(
                (b) =>
                  Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
                  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2,
              ),
          );
        }),
        wideInputs: [
          ...document.querySelectorAll("input,textarea,button,video"),
        ].filter((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.width > 0 &&
            r.right > innerWidth + 2 &&
            !el.closest("[class*=scroll]")
          );
        }).length,
      }));
      assert.ok(
        metrics.scroll <= width &&
          metrics.broken === 0 &&
          !metrics.navOverlap &&
          !metrics.wideInputs,
        path + " " + width + " " + JSON.stringify(metrics),
      );
      matrix.push({ path, width, ...metrics });
      if (path === "index.html") await snap("home-" + width);
    }
    done(
      pages.length +
        " pages at " +
        width +
        "px, images, navigation and controls",
    );
  }
  assert.deepEqual(bad, []);
  page.off("response", badResponse);
  await go("index.html");
  for (const [left, right] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [3, 2],
    [1, 2],
    [0, 0],
  ]) {
    await click("#resetButton");
    for (let n = 0; n < left; n++) await l("#buuzButton").press("Enter");
    for (let n = 0; n < right; n++) await l("#huushuurButton").press("Space");
    assert.equal(await content("#totalCount"), String(left + right));
    const ratio = left + right ? (left / (left + right)) * 100 : 50;
    assert.equal(await content("#buuzPercent"), Math.round(ratio) + "%");
    assert.ok(
      Math.abs(
        (await l("#buuzMeter").evaluate((el) => parseFloat(el.style.width))) -
          ratio,
      ) < 0.01,
    );
    assert.ok(
      Math.abs(
        (await l("#buuzBar").evaluate((el) => parseFloat(el.style.width))) -
          (30 + 0.4 * ratio),
      ) < 0.01,
    );
    if (left === 3) await snap("vote-3-2", "#buuzBar");
  }
  done("Vote 0:0, 1:0, 0:1, 3:2, 1:2, reset and keyboard");
  await go("news.html");
  await state("#noticeStatus", "success");
  await state("#newsStatus", "success");
  assert.ok((await page.locator("#newsRows tr").count()) >= 3);
  assert.equal(await l("#newsRows tr").locator("td").count(), 6);
  await click(".lab6-panel summary");
  await click("#noticeError");
  await state("#noticeStatus", "error");
  await click("#loadNotice");
  await state("#noticeStatus", "success");
  await click("#loadEmpty");
  await state("#newsStatus", "empty");
  await click("#newsError");
  await state("#newsStatus", "error");
  await click("#loadNews");
  await state("#newsStatus", "success");
  await page.route("**/data/news.json", (r) =>
    r.fulfill({ contentType: "application/json", body: "{" }),
  );
  await click("#loadNews");
  await state("#newsStatus", "error");
  await page.unroute("**/data/news.json");
  await click("#loadNews");
  await state("#newsStatus", "success");
  await page.route("**/fragments/news-notice.html", (r) =>
    r.fulfill({ contentType: "text/html", body: " " }),
  );
  await click("#loadNotice");
  await state("#noticeStatus", "empty");
  await page.unroute("**/fragments/news-notice.html");
  await click("#loadNotice");
  await state("#noticeStatus", "success");

  await click("#postError");
  await state("#postStatus", "error");
  await fill("#newsFeedback [name=name]", "Демо");
  await fill("#newsFeedback textarea", "Туршилтын санал");
  await page.route("**/api/feedback", (r) =>
    r.fulfill({ status: 502, contentType: "text/html", body: "Unavailable" }),
  );
  await click("#sendFeedback");
  await state("#postStatus", "error");
  assert.match(await content("#postStatus"), /502/);
  await page.unroute("**/api/feedback");
  await click("#sendFeedback");
  await state("#postStatus", "success");
  await snap("feedback-post", "#postStatus");
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await l(".lab4-sun").evaluate(
      (el) => getComputedStyle(el).animationPlayState,
    ),
    "paused",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  assert.equal(
    await l(".lab4-sun").evaluate(
      (el) => getComputedStyle(el).animationPlayState,
    ),
    "running",
  );
  await snap("delivery-scene", ".lab4-scene");
  done("HTML/JSON GET, empty, 404, POST, HTML 502 recovery, reduced motion");
  await go("contact.html");
  await fill("[name=email]", "bad-email");
  await fill("[name=phone]", "1234");
  assert.ok(await l("[name=email]").evaluate((e) => e.validity.typeMismatch));
  assert.ok(
    await l("[name=phone]").evaluate((e) => e.validity.patternMismatch),
  );
  await fill("[name=email]", "demo@example.com");
  await fill("[name=phone]", "00000000");
  await fill("[name=name]", "Демо");
  await select("[name=subject]", "Цэс");
  await fill("[name=message]", "Сургалтын жишээ санал");
  await click("form [type=submit]");
  assert.match(await content("#contact-result"), /шалгагдлаа/);
  done("Contact email, phone and successful form validation");
  await go("services/delivery.html");
  await select("#zone-select", "outside");
  await click("#zone-form button");
  assert.match(await content("#zone-result"), /гадуур/);
  await go("services/catering.html");
  await fill("[name=guests]", "20");
  assert.match(await content("#catering-price"), /700,000₮/);
  await click("button[type=reset]");
  await page.waitForFunction(() =>
    document.getElementById("catering-price").textContent.includes("1,050,000"),
  );
  assert.match(await content("#catering-price"), /1,050,000₮/);
  for (const [key, value] of Object.entries({
    name: "Демо",
    phone: "00000000",
    email: "demo@example.com",
    date: "2099-12-01",
    time: "12:00",
    venue: "Жишээ танхим",
  })) {
    await fill("#catering-form [name=" + key + "]", value);
  }
  await select("[name=eventType]", "Сургалт, семинар");
  await l("[name=consent]").check();
  await click("#catering-form [type=submit]");
  assert.match(await content("#catering-result"), /1,050,000₮/);

  await go("services/offers.html");
  await page.clock.setFixedTime(new Date("2026-12-01T12:00:00+08:00"));
  await fill("#coupon-code", "buuz10");
  await click("#coupon-form [type=submit]");
  assert.match(await content("#coupon-result"), /54,000₮/);
  await click("#coupon-form [type=submit]");
  assert.match(await content("#coupon-result"), /54,000₮/);
  await snap("coupon-quote", "#coupon-result");
  await fill("#coupon-code", "FREEDEL");
  await click("#coupon-form [type=submit]");
  assert.match(await content("#coupon-result"), /дууссан/);
  await fill("#coupon-code", "XYZ");
  await click("#coupon-form [type=submit]");
  assert.match(await content("#coupon-result"), /хүчингүй/);
  await click("#coupon-form [type=reset]");
  assert.ok(await l("#coupon-code").evaluate((e) => e.validity.valueMissing));
  await go("services/feedback.html");
  await l('[name=taste][value="3"]').focus();
  await page.keyboard.press("Space");
  assert.ok(await l('[name=taste][value="3"]').isChecked());
  assert.ok((await page.locator("#service-live article").count()) >= 3);
  for (const key of ["speed", "service"])
    await l("[name=" + key + "][value='4']").press("Space");
  await select("#feedback-form [name=type]", { index: 1 });
  await fill("#feedback-form [name=name]", "Демо");
  await fill("#feedback-form [name=email]", "demo@example.com");
  await fill("#feedback-form textarea", "Сургалтын үнэлгээ.");
  const consent = l("#feedback-form [name=consent]");
  if (await consent.count()) await consent.check();
  await click("#feedback-form [type=submit]");
  assert.match(await content("#feedback-result"), /3 \/ 5/);

  done(
    "Delivery, catering, coupon thresholds, expiry, reset, rating and service JSON",
  );
  await go("booking/seating.html");
  await fill("#seat-guests", "7");
  assert.equal(await page.locator("#seat-options button:enabled").count(), 2);
  await click('#seat-options button[data-room-id="group"]:enabled');
  await click("#seat-result a");
  await page.waitForSelector("#booking-form [type=submit]:enabled");
  assert.equal(await l("[name=guests]").inputValue(), "7");
  await fill("[name=name]", "Демо");
  await fill("[name=phone]", "00000000");
  await fill("#booking-date", "2026-12-07");
  await fill("[name=time]", "14:00");
  await click('[aria-label="Бууз нэмэх"]');
  await click('[aria-label="Бууз нэмэх"]');
  await click("#booking-form [type=submit]");
  await click("#booking-result a");
  await page.waitForSelector("#manage-delete:visible");
  assert.match(await content("#manage-result"), /19,000₮/);
  page.once("dialog", (d) => d.dismiss());
  await click("#manage-delete");
  assert.ok(await l("#manage-delete").isVisible());
  page.once("dialog", (d) => d.accept());
  await click("#manage-delete");
  assert.match(await content("#manage-result"), /устгалаа/);
  await page.evaluate(() => localStorage.setItem("restaurant_bookings", "{"));
  await click("#manage-booking-form [type=submit]");
  assert.match(await content("#manage-result"), /уншиж чадсангүй/);
  await go("booking/faq.html");
  await fill("#booking-faq-query", "xxxx");
  assert.match(await content("#booking-faq-list"), /олдсонгүй/);
  await fill("#booking-faq-query", "");
  await l("#booking-faq-list summary").press("Enter");
  assert.ok(await l("#booking-faq-list details").evaluate((d) => d.open));
  done(
    "Party capacity, shared cart, lookup, cancel/confirm, damaged storage and keyboard FAQ",
  );
  await go("menu/index.html");
  await fill("#menu-query", "Цуйван");
  await select("#menu-filter", "drink");
  assert.equal(await page.locator("#menu-items article").count(), 0);
  await click("#clear-menu");
  assert.equal(await page.locator("#menu-items article").count(), JSON.parse(readFileSync(resolve(root, "data/menu.json"))).items.length);
  await go("menu/dish.html?id=tsuivan");
  assert.equal(await content("#dish-title"), "Цуйван");
  await click(".dish-info a.btn");
  await page.waitForSelector("#booking-foods article");
  assert.match(await content("#menu h3"), /14,000₮/);
  await go("menu/dish.html?id=missing");
  assert.match(await content("#page-title"), /олдсонгүй/);
  await go("menu/compare.html");
  await select("#food-b", "buuz");
  assert.match(await content("#compare-body"), /Ижил/);
  await click("#reset-compare");
  assert.match(await content("#compare-body"), /Хуушуур/);
  await go("menu/ingredients.html");
  await fill("#ingredient-query", "xxx");
  assert.match(await content("#ingredients-body"), /олдсонгүй/);
  await go("menu/sets.html");
  await fill("[name=guests]", "5");
  assert.match(await content("#set-result"), /93,000₮/);
  await click("#set-plus");
  assert.match(await content("#set-result"), /155,000₮/);
  await click("#set-minus");
  await click("#set-form [type=reset]");
  await page.waitForFunction(() =>
    document.getElementById("set-result").textContent.includes("31,000"),
  );
  assert.match(await content("#set-result"), /31,000₮/);
  done(
    "Menu combined filters, details by ID, invalid ID, compare reset, ingredient and set calculator",
  );
  await go("visit/access.html");
  await select("#access-form select", { index: 1 });
  await click("#access-form [type=submit]");
  assert.match(await content("#access-answer"), /Лавлах асуулт/);

  await go("visit/hours.html");
  assert.equal(await page.locator("#hours-body tr").count(), 7);
  await go("visit/spaces.html");
  await fill("#space-count", "17");
  await click("#only-fit");
  assert.equal(await page.locator("#visit-spaces article").count(), 1);
  await go("visit/planner.html");
  await fill("#plan-date", "2026-12-07");
  await fill("[name=time]", "07:00");
  await click("#visit-plan-form [type=submit]");
  assert.match(await content("#visit-plan-result"), /хуваарь/);
  await fill("[name=time]", "14:00");
  await fill("#plan-guests", "4");
  await select("[name=space]", "quiet");
  await fill("#plan-guests", "17");
  assert.ok(await l('[name=space] option[value="quiet"]').evaluate(el => el.disabled));
  assert.notEqual(await l("[name=space]").inputValue(), "quiet");
  await select("[name=space]", "central");
  await click("#visit-plan-form [type=submit]");
  await snap("visit-plan", "#visit-plan-result");
  await click("#visit-plan-result a");
  await page.waitForSelector("#booking-form [type=submit]:enabled");
  assert.equal(await l("[name=guests]").inputValue(), "17");
  assert.equal(await l("[name=time]").inputValue(), "14:00");
  done(
    "Seven-day hours, capacity, closed time and planner-to-booking transfer",
  );
  await page.route("**/data/menu.json", (r) =>
    r.fulfill({ json: { items: [null], seasonal: [] } }),
  );
  await go("menu/index.html");
  await state("#data-status", "error");
  await page.unroute("**/data/menu.json");
  await click("#data-status button");
  await state("#data-status", "success");

  await go("cultureint.html");
  await fill("#culture-query", "no-match");
  assert.match(await content("#heritage-list"), /олдсонгүй/);
  await go("cooking.html");
  await click("#next-step");
  assert.match(await content("#cook-step"), /2 \/ 4/);
  await click("#first-step");
  assert.ok(await l("#prev-step").isDisabled());
  await go("recipe.html");
  await fill("#recipe-search", "Цуйван");
  assert.equal(
    await page.locator(".food-container article:visible").count(),
    1,
  );
  await fill("#recipe-people", "8");
  await click("#recipe-form button");
  assert.match(await content("#recipe-result"), /800 г/);
  await go("terminology.html");
  await fill("#term-query", "Бүлүүр");
  await l("#term-list summary").press("Enter");
  assert.ok(await l("#term-list details").evaluate((d) => d.open));
  await go("media.html");
  for (const v of await page.locator("video").all()) {
    const media = await v.evaluate(async (e) => {
      e.muted = true;
      await e.play();
      e.currentTime = 3;
      await new Promise((resolve) =>
        e.addEventListener("seeked", resolve, { once: true }),
      );
      e.pause();
      return [e.currentTime, e.paused, e.videoWidth];
    });
    assert.ok(media[0] >= 2.9 && media[1] && media[2] > 0);
  }
  await go("index.html");
  const audio = await l("audio").evaluate(async (a) => {
    a.muted = true;
    await a.play();
    a.pause();
    return a.duration;
  });
  assert.ok(audio > 0);
  done(
    "Culture search, stepper, recipe scaling, glossary, four videos play/seek/pause and audio",
  );
  assert.deepEqual(errors, []);
  done("No uncaught page errors in tested flows");
  if (save)
    writeFileSync(
      resolve(evidence, "phase2-results.json"),
      JSON.stringify(
        { browser: browser.version(), matrix, checks: report },
        null,
        2,
      ) + "\n",
    );
} finally {
  await browser.close();
}
