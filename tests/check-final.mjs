// Run node server.js first. Playwright supplies independent browser contexts for each case.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
import { readFileSync } from "node:fs";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:8000";
const json = (file) => JSON.parse(readFileSync(new URL("../data/" + file, import.meta.url)));
const visit = json("visit.json");
const menu = json("menu.json");
let browser;

before(async () => {
  browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : { channel: "chrome" });
});
after(async () => { await browser?.close(); });

async function scenario(run) {
  const context = await browser.newContext({ locale: "mn-MN", timezoneId: "Asia/Ulaanbaatar" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(5500);
  try {
    await run(page, context);
    assert.deepEqual(errors, [], "Uncaught browser errors");
  } finally {
    await context.close();
  }
}
const go = (page, path) => page.goto(new URL(path, base).href, { waitUntil: "domcontentloaded" });
const state = (page, selector, value, timeout) =>
  page.locator(selector + '[data-state="' + value + '"]').waitFor({ state: "attached", timeout });
const money = (amount) => amount.toLocaleString("en-US") + "₮";

const memberPages = [
  ["index.html", "about.html", "news.html", "contact.html", "sitemap.html"],
  ["services/index.html", "services/delivery.html", "services/catering.html", "services/offers.html", "services/feedback.html"],
  ["booking/index.html", "booking/seating.html", "booking/group.html", "booking/manage.html", "booking/faq.html"],
  ["menu/index.html", "menu/dish.html?id=buuz", "menu/compare.html", "menu/ingredients.html", "menu/sets.html"],
  ["visit/index.html", "visit/hours.html", "visit/spaces.html", "visit/access.html", "visit/planner.html"],
  ["cultureint.html", "cooking.html", "recipe.html", "media.html", "terminology.html"],
];
const primaryPaths = memberPages.map(([first]) => "/" + first);
for (const [member, pages] of [...memberPages, ["recipedelge.html"]].entries()) {
  test((member < 6 ? "Member " + (member + 1) : "Additional recipe") + " · responsive landmarks, navigation and page headings", () => scenario(async (page) => {
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of pages) {
        const response = await go(page, path);
        assert.equal(response.status(), 200, path);
        await page.waitForLoadState("load");
        const menu = page.locator(".menu-toggle");
        const section = page.locator(".section-toggle");
        const primary = page.locator("#primary-navigation");
        const secondary = page.locator("#section-navigation");
        const narrow = width <= 850;
        assert.equal(await menu.isVisible(), narrow);
        assert.equal(await section.isVisible(), narrow);
        assert.equal(await primary.isVisible(), !narrow);
        assert.equal(await secondary.isVisible(), !narrow);
        if (narrow) {
          assert.ok((await page.locator("header").boundingBox()).height <= 72, "Compact closed navigation");
          assert.equal(await menu.getAttribute("aria-expanded"), "false");
          assert.equal(await section.getAttribute("aria-expanded"), "false");
          await section.press("Space");
          assert.equal(await section.getAttribute("aria-expanded"), "true");
          assert.equal(await secondary.isVisible(), true);
          assert.equal(await primary.isVisible(), false);
          await menu.press("Enter");
          assert.equal(await menu.getAttribute("aria-expanded"), "true");
          assert.equal(await secondary.isVisible(), true);
        } else {
          const rows = await primary.locator("a").evaluateAll(links =>
            links.map(link => Math.round(link.getBoundingClientRect().top)));
          assert.equal(new Set(rows).size, 1, "Six desktop sections share one row");
          assert.ok((await secondary.boundingBox()).y >= (await primary.boundingBox()).y);
        }
        const expected = member >= 5 ? [...memberPages[5], "recipedelge.html"] : memberPages[member];
        const actual = await secondary.locator("a:visible").evaluateAll(links =>
          links.map(link => new URL(link.href).pathname.slice(1)));
        assert.deepEqual(actual.sort(), expected.map(path => path.split("?")[0]).sort());
        const problems = await page.evaluate(async (sections) => {
          await document.fonts.ready;
          const issues = [];
          const shown = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden";
          const normalize = (url) => new URL(url).pathname.replace(/\/$/, "/index.html");
          for (const selector of ["header", "main", "footer"]) {
            if (![...document.querySelectorAll(selector)].some(shown)) issues.push("Missing " + selector);
          }
          const mainMenu = [...document.querySelectorAll("nav")].find((nav) =>
            sections.every((path) => [...nav.querySelectorAll("a")].some((a) => normalize(a.href) === path && shown(a))));
          if (!mainMenu) issues.push("Six connected sections missing");
          const headings = [...document.querySelectorAll("h1")].filter(shown);
          if (!headings.length) issues.push("Missing visible page heading");
          for (const heading of headings) {
            const rect = heading.getBoundingClientRect();
            if (rect.left < -1 || rect.right > innerWidth + 1 || heading.scrollWidth > heading.clientWidth + 2) {
              issues.push("Clipped heading " + heading.innerText);
            }
          }
          const current = [...document.querySelectorAll('header nav a[aria-current="page"]')];
          if (!current.some((a) => normalize(a.href) === normalize(location.href))) {
            issues.push("Navigation does not identify this page");
          }
          for (const a of document.querySelectorAll("header nav a, footer nav a")) {
            const r = a.getBoundingClientRect();
            if (r.width < 24 || r.height < 24) issues.push("Small navigation target: " + a.innerText);
          }
          if (![...document.querySelectorAll("header a, footer a")].some((a) => normalize(a.href) === "/index.html")) {
            issues.push("No route back home");
          }
          for (const el of document.querySelectorAll('input:not([type=hidden]), select, textarea')) {
            if (!shown(el) || el.type === "submit" || el.type === "button") continue;
            if (!el.labels?.length && !el.getAttribute("aria-label") && !el.getAttribute("aria-labelledby")) {
              issues.push("Missing input label: " + (el.id || el.name));
            }
          }
          if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) issues.push("Horizontal overflow");
          return issues;
        }, primaryPaths);
        assert.deepEqual(problems, [], path + " at " + width + "px: " + problems.join(", "));
        if (narrow) {
          await primary.locator("a").first().focus();
          await page.keyboard.press("Escape");
          assert.equal(await menu.getAttribute("aria-expanded"), "false");
          assert.equal(await menu.evaluate(el => el === document.activeElement), true);
          assert.equal(await secondary.isVisible(), true);
          await secondary.locator("a").first().focus();
          await page.keyboard.press("Escape");
          assert.equal(await section.getAttribute("aria-expanded"), "false");
          assert.equal(await section.evaluate(el => el === document.activeElement), true);
          assert.equal(await primary.isVisible(), false);
        } else {
          await secondary.locator("a").first().focus();
          await page.keyboard.press("Escape");
          assert.equal(await secondary.isVisible(), true);
        }
      }
    }
  }));
}

// The same request exercises all four states while keeping the real rendering and retry code.
const dataCases = [
  ["Home", "news.html", "home-news.json", "#news-load-status", () => [], () => [null]],
  ["Services", "services/index.html", "service-guide.json", "#service-load-status", () => [], () => [null]],
  ["Booking", "booking/faq.html", "booking.json", "#data-status", (d) => ({ ...d, faqs: [] }), (d) => ({ ...d, faqs: [{ q: false, a: 3 }] })],
  ["Menu", "menu/index.html", "menu.json", "#data-status", (d) => ({ ...d, items: [], sets: [] }), (d) => ({ ...d, items: [{ ...d.items[0], price: "9500" }] })],
  ["Visit", "visit/spaces.html", "visit.json", "#data-status", (d) => ({ ...d, spaces: [] }), (d) => ({ ...d, spaces: [{ ...d.spaces[0], capacity: -1 }] })],
  ["Culture", "recipe.html", "culture.json", "#data-status", (d) => ({ ...d, recipes: [] }), (d) => ({ ...d, recipes: [{ ...d.recipes[0], base: "4" }] })],
];
for (const [group, path, file, status, empty, invalid] of dataCases) {
  test(group + " · delayed/200/empty/404/malformed/HTML/wrong-type/offline JSON and button retry", () => scenario(async (page) => {
    const routePattern = "**/data/" + file;
    const fixture = json(file);
    let release;
    const gate = new Promise((resolve) => { release = resolve; });
    await page.route(routePattern, async (route) => {
      await gate;
      await route.fulfill({ json: fixture });
    });
    try {
      await go(page, path);
      await state(page, status, "loading");
    } finally { release(); }
    await state(page, status, "success");
    await page.unroute(routePattern);
    const failures = [
      ["empty", (r) => r.fulfill({ json: empty(fixture) })],
      ["404", (r) => r.fulfill({ status: 404, body: "missing" })],
      ["malformed", (r) => r.fulfill({ contentType: "application/json", body: "{" })],
      ["HTML", (r) => r.fulfill({ contentType: "text/html", body: "<h1>Unavailable</h1>" })],
      ["wrong type", (r) => r.fulfill({ json: invalid(fixture) })],
      ["offline", (r) => r.abort("internetdisconnected")],
    ];
    for (const [fault, serve] of failures) {
      await page.route(routePattern, serve);
      await go(page, path);
      try {
        await state(page, status, fault === "empty" ? "empty" : "error");
      } catch (error) {
        throw new Error(group + " failed to show " + fault + " state", { cause: error });
      }
      await page.unroute(routePattern);
    }
    await page.locator(status + " button").click();
    await state(page, status, "success");
  }));
}

test("Lab 6 · real 10-second timeout, rapid duplicate activation, retry and restored controls", () => scenario(async (page) => {
  await go(page, "news.html");
  await state(page, "#newsStatus", "success");
  await page.locator(".lab6-panel summary").click();
  let count = 0;
  await page.route("**/data/news.json", () => { count += 1; });
  const started = Date.now();
  await page.locator("#loadNews").evaluate((button) => { button.click(); button.click(); });
  await state(page, "#newsStatus", "loading");
  assert.equal(await page.locator("#loadNews").isDisabled(), true);
  await state(page, "#newsStatus", "error", 16000);
  assert.ok(Date.now() - started >= 9400, "Timeout should allow one ten-second request");
  assert.equal(count, 1, "Repeated clicks sent multiple requests");
  assert.match(await page.locator("#newsStatus").innerText(), /хугацаа/i);
  assert.equal(await page.locator("#loadNews").isEnabled(), true);
  await page.unroute("**/data/news.json");
  await page.locator("#loadNews").click();
  await state(page, "#newsStatus", "success");
}));

const frozen = new Date("2026-12-01T12:00:00+08:00");
const bookingCount = (page) => page.evaluate(() =>
  JSON.parse(localStorage.getItem("restaurant_bookings") || "[]").length);
const bookingPages = ["index.html", "booking/index.html", "visit/planner.html"];
function setParty(form, value) {
  return form.locator('[name="guests"]').evaluate((input, count) => {
    input.value = String(count);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
}
async function bookingFields(form, planner) {
  if (!planner) {
    await form.locator('[name="name"]').fill("Демо");
    await form.locator('[name="phone"]').fill("99110000");
  }
  await setParty(form, 2);
}
for (const path of bookingPages) {
  const planner = path.startsWith("visit");
  const formSelector = planner ? "#visit-plan-form" : "#booking-form";
  const result = planner ? "#visit-plan-result" : "#booking-result";
  test(path + " · local past, Sunday hours, closed day, data-driven boundaries and valid booking", () => scenario(async (page) => {
    await page.clock.setFixedTime(frozen);
    const fixture = structuredClone(visit);
    const monday = fixture.hours.find((row) => row.day === "Даваа");
    const wednesday = fixture.hours.find((row) => row.day === "Лхагва");
    Object.assign(monday, { open: "14:15", close: "15:30" });
    Object.assign(wednesday, { closed: true });
    await page.route("**/data/visit.json", (r) => r.fulfill({ json: fixture }));
    await go(page, path);
    const form = page.locator(formSelector);
    await form.locator('[type="submit"]:enabled').waitFor();
    await bookingFields(form, planner);
    for (const [date, time] of [
      ["2026-11-30", "14:30"], ["2026-12-01", "11:59"],
      ["2026-12-02", "13:00"], ["2026-12-06", "10:59"],
      ["2026-12-06", "21:00"], ["2026-12-06", "22:00"],
      ["2026-12-07", "14:14"], ["2026-12-07", "15:30"],
      ["", "14:20"], ["2026-12-07", ""],
    ]) {
      await form.locator('[name="date"]').fill(date);
      await form.locator('[name="time"]').fill(time);
      await form.locator('[type="submit"]').click();
      assert.equal(await bookingCount(page), 0, path + " accepted " + date + " " + time);
      assert.equal(await page.locator(result + " a:visible").count(), 0, path + " forwarded invalid data");
      const feedback = await form.evaluate((f) => !f.checkValidity()) ||
        (await page.locator(result).isVisible() && Boolean((await page.locator(result).innerText()).trim()));
      assert.ok(feedback, path + " no user-facing feedback for " + date + " " + time);
    }
    await form.locator('[name="date"]').fill("2026-12-07");
    await form.locator('[name="time"]').fill("14:15");
    await form.locator('[type="submit"]').click();
    await page.locator(result + " a").first().waitFor();
    assert.equal(await bookingCount(page), planner ? 0 : 1, "Opening minute should be accepted");
  }));
  test(path + " · missing schedule fails closed", () => scenario(async (page) => {
    await page.route("**/data/visit.json", (route) => route.fulfill({ status: 503, body: "down" }));
    await go(page, path);
    const form = page.locator(formSelector);
    await page.locator('[data-state="error"]:visible').first().waitFor();
    await bookingFields(form, planner);
    await form.locator('[name="date"]').fill("2099-12-07");
    await form.locator('[name="time"]').fill("14:15");
    const button = form.locator('[type="submit"]');
    if (await button.isEnabled()) await button.click();
    assert.equal(await bookingCount(page), 0);
    assert.equal(await page.locator(result + " a:visible").count(), 0);
  }));
}

test("Planner · shared hall IDs, disabled capacity, reset, valid transfer and invalid URL fields", () => scenario(async (page) => {
  await page.clock.setFixedTime(frozen);
  assert.ok(visit.spaces.every((hall) => typeof hall.id === "string" && hall.id.length), "Every hall requires a stable ID");
  assert.equal(new Set(visit.spaces.map((hall) => hall.id)).size, visit.spaces.length);
  await go(page, "visit/planner.html");
  const form = page.locator("#visit-plan-form");
  const hall = form.locator('[name="space"]');
  const halls = [...visit.spaces].sort((a, b) => a.capacity - b.capacity);
  const small = halls[0], big = halls.at(-1);
  await form.locator('[type="submit"]:enabled').waitFor();
  await setParty(form, small.capacity);
  await hall.selectOption(small.id);
  await setParty(form, big.capacity);
  assert.notEqual(await hall.inputValue(), small.id, "Previously selected small hall is still selected");
  const smallOption = hall.locator('option[value="' + small.id + '"]');
  if (await smallOption.count()) assert.equal(await smallOption.evaluate((el) => el.disabled), true);
  await hall.selectOption(big.id);
  await form.locator('[name="date"]').fill("2026-12-07");
  await form.locator('[name="time"]').fill("14:30");
  await form.locator('[type="submit"]').click();
  const link = page.locator("#visit-plan-result a");
  const transfer = await link.getAttribute("href");
  const url = new URL(transfer, page.url());
  assert.ok([...url.searchParams.values()].includes(big.id));
  await form.locator('[type="reset"]').click();
  await link.waitFor({ state: "detached" });
  await go(page, url.href);
  const target = page.locator("#booking-form");
  await target.locator('[type="submit"]:enabled').waitFor();
  for (const [key, value] of Object.entries({area: big.id, date: "2026-12-07", time: "14:30", guests: String(big.capacity)})) {
    assert.equal(await target.locator('[name="' + key + '"]').inputValue(), value, "Planner field " + key);
  }
  url.searchParams.set("room", "unknown-id");
  url.searchParams.set("date", "2026-02-31");
  url.searchParams.set("time", "25:99");
  url.searchParams.set("guests", "-4");
  await go(page, url.href);
  await target.locator('[type="submit"]:enabled').waitFor();
  assert.notEqual(await target.locator('[name="area"]').inputValue(), "unknown-id");
  assert.notEqual(await target.locator('[name="date"]').inputValue(), "2026-02-31");
  assert.notEqual(await target.locator('[name="time"]').inputValue(), "25:99");
  const corrected = await target.locator('[name="guests"]').inputValue();
  assert.ok(corrected === "" || (Number.isInteger(Number(corrected)) && Number(corrected) >= 1));
  await state(page, "#reservation-status", "invalid");
  assert.equal(await bookingCount(page), 0);
}));

const cartKey = "khukh_cart_v1";
const cartLines = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "[]"), cartKey);
const unit = (id) => menu.items.find((food) => food.id === id).price;
async function total(page, id, amount) {
  const field = page.locator(id);
  await field.waitFor();
  await page.waitForFunction(([selector, value]) => {
    const numbers = document.querySelector(selector)?.textContent.match(/[\d][\d,\s\u00a0]*\s*₮/g) || [];
    return numbers.some((n) => Number(n.replace(/\D/g, "")) === value);
  }, [id, amount]);
}
function change(page, id, direction) {
  return page.getByRole("button", { name: menu.items.find((item) => item.id === id).name +
    (direction === 1 ? " нэмэх" : " хасах"), exact: true }).first();
}
async function storedCart(page, lines) {
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [cartKey, lines]);
}
test("Cart · home → dish → checkout → set, persistent unique lines, recalculated prices and quantity limits", () => scenario(async (page) => {
  await go(page, "index.html");
  await change(page, "buuz", 1).click();
  await change(page, "buuz", 1).click();
  await go(page, "menu/index.html");
  await page.locator('a[href*="dish.html?id=tsuivan"]').first().click();
  await page.locator(".dish-info a.btn").click();
  await total(page, "#cart-total", 2 * unit("buuz") + unit("tsuivan"));
  await page.reload();
  await total(page, "#cart-total", 2 * unit("buuz") + unit("tsuivan"));
  await change(page, "buuz", -1).click();
  await total(page, "#cart-total", unit("buuz") + unit("tsuivan"));
  await go(page, "menu/sets.html");
  const set = menu.sets.find((item) => item.id === "set-couple");
  await page.locator('#set-form [name="set"]').selectOption(set.id);
  await page.locator('#set-form [name="guests"]').fill(String(set.capacity + 1));
  await page.locator("#add-set").click();
  await go(page, "booking/index.html");
  await total(page, "#cart-total", unit("buuz") + unit("tsuivan") + 2 * set.price);
  let lines = await cartLines(page);
  assert.equal(lines.filter((item) => item.id === set.id).length, 1);
  assert.equal(lines.find((item) => item.id === set.id).quantity, 2);
  await storedCart(page, JSON.stringify([
    { id: "buuz", name: "forged", price: 999999999, quantity: 1 },
    { id: "tsuivan", price: 1, quantity: "NaN" }, { id: "unknown", price: 1, quantity: 7 },
  ]));
  await go(page, "index.html");
  await total(page, "#cart-total", unit("buuz"));
  assert.doesNotMatch(await page.locator("#cart-lines").innerText(), /forged|NaN|999999999/);
  const plus = change(page, "buuz", 1), minus = change(page, "buuz", -1);
  await plus.evaluate((b) => { for (let i = 0; i < 23; i++) b.click(); });
  await total(page, "#cart-total", 20 * unit("buuz"));
  lines = await cartLines(page);
  assert.equal(lines.filter((row) => row.id === "buuz").length, 1);
  assert.equal(lines.find((row) => row.id === "buuz").quantity, 20);
  await minus.evaluate((b) => { for (let i = 0; i < 23; i++) b.click(); });
  await total(page, "#cart-total", 0);
  assert.ok((await cartLines(page)).every((row) => row.quantity >= 0));
  await storedCart(page, "{");
  await go(page, "booking/index.html");
  await total(page, "#cart-total", 0);
  await change(page, "buuz", 1).click();
  await total(page, "#cart-total", unit("buuz"));
}));

async function applyCoupon(page, code) {
  const field = page.locator("#cart-coupon");
  await field.fill(code);
  await field.press("Tab");
}
test("Cart · delivery once, valid code, no stacking, threshold revalidation, expiry", () => scenario(async (page) => {
  await page.clock.setFixedTime(frozen);
  await go(page, "booking/index.html");
  const plus = change(page, "buuz", 1);
  for (let i = 0; i < 4; i++) await plus.click();
  const subtotal = 4 * unit("buuz");
  await page.locator("#cart-delivery").selectOption("I");
  await applyCoupon(page, "BUUZ10");
  await total(page, "#cart-total", subtotal + 3000 - subtotal / 10);
  await applyCoupon(page, "BUUZ10");
  await total(page, "#cart-total", subtotal + 3000 - subtotal / 10);
  await change(page, "buuz", -1).click();
  await total(page, "#cart-total", subtotal - unit("buuz") + 3000);
  await applyCoupon(page, "BAD");
  await total(page, "#cart-discount", 0);
  await plus.click();
  await applyCoupon(page, "FREEDEL");
  await total(page, "#cart-discount", 0);
  await page.clock.setFixedTime(new Date("2026-11-20T12:00:00+08:00"));
  await plus.click();
  await plus.click();
  await applyCoupon(page, "FREEDEL");
  await total(page, "#cart-total", 6 * unit("buuz"));
  await page.locator("#cart-delivery").selectOption("pickup");
  await total(page, "#cart-discount", 0);
  await total(page, "#cart-total", 6 * unit("buuz"));
  await applyCoupon(page, "FIRST5");
  await total(page, "#cart-total", 6 * unit("buuz") - 5000);
  const form = page.locator("#booking-form");
  await bookingFields(form, false);
  await form.locator('[name="date"]').fill("2026-12-07");
  await form.locator('[name="time"]').fill("14:15");
  await form.locator('[type="submit"]').click();
  const lookup = page.locator("#booking-result a");
  await lookup.waitFor();
  const manageURL = await lookup.getAttribute("href");
  await go(page, "booking/index.html");
  await plus.click();
  await plus.click();
  await plus.click();
  await applyCoupon(page, "FIRST5");
  await total(page, "#cart-discount", 0);
  await go(page, manageURL);
  page.once("dialog", dialog => dialog.accept());
  await page.locator("#manage-delete").click();
  assert.equal(await bookingCount(page), 0);
  await go(page, "booking/index.html");
  await total(page, "#cart-discount", 0);
  assert.match(await page.locator("#cart-conditions").innerText(), /нөхцөл/);
}));
test("Coupon calculator · real restaurant date compared with expiry independently of the fixture clock", () => scenario(async (page) => {
  await go(page, "services/offers.html");
  const day = await page.evaluate(() => new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ulaanbaatar", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date()));
  await page.locator("#coupon-code").fill("BUUZ10");
  await page.locator('#coupon-form [name="amount"]').fill("60000");
  await page.locator('#coupon-form [type="submit"]').click();
  assert.match(await page.locator("#coupon-result").innerText(), day > "2026-12-31" ? /дууссан/ : /54,000₮/);
}));

const motions = [
  ["Home", "news.html", ".lab4-sun"], ["Services", "services/index.html", "#service-live article"],
  ["Booking", "booking/seating.html", ".project-paper"], ["Menu", "menu/index.html", "#menu-items article"],
  ["Visit", "visit/spaces.html", "#visit-spaces article"], ["Culture", "media.html", ".scene .sky"],
];
for (const [member, path, selector] of motions) {
  test(member + " · CSS motion and reduced-motion on actual rendered content", () => scenario(async (page) => {
    await go(page, path);
    const el = page.locator(selector).first();
    await el.waitFor();
    const motion = () => el.evaluate((node) => {
      const s = getComputedStyle(node);
      return { name: s.animationName, paused: s.animationPlayState, duration: parseFloat(s.animationDuration) };
    });
    const normal = await motion();
    assert.ok(normal.name !== "none" && normal.duration > 0 && normal.paused === "running", selector);
    if (member === "Culture") {
      await page.locator('label[for="motion-toggle"]').click();
      assert.equal((await motion()).paused, "paused");
      await page.locator('label[for="motion-toggle"]').click();
    }
    if (member === "Visit") {
      await el.evaluate(node => Promise.all(node.getAnimations().map(animation => animation.finished)));
      await el.hover();
      await page.waitForFunction(css => {
        const transform = getComputedStyle(document.querySelector(css)).transform;
        return new DOMMatrixReadOnly(transform === "none" ? undefined : transform).m42 < -2.5;
      }, selector);
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    if (member === "Visit") assert.equal(await el.evaluate(node => getComputedStyle(node).transform), "none");
    const reduced = await motion();
    assert.ok(reduced.name === "none" || reduced.duration <= .001 || reduced.paused === "paused", selector);
  }));
}

test("Home · keyboard modal focus, Tab containment, Escape and return focus", () => scenario(async (page) => {
  await go(page, "index.html");
  const open = page.locator(".food-detail-btn").first();
  await open.focus();
  await open.press("Enter");
  const modal = page.locator('[role="dialog"]');
  await modal.waitFor();
  await page.keyboard.press("Tab");
  assert.equal(await modal.evaluate((el) => el.contains(document.activeElement)), true);
  await page.keyboard.press("Escape");
  await modal.waitFor({ state: "hidden" });
  assert.equal(await open.evaluate((el) => el === document.activeElement), true);
}));

test("Catering · distinct service rates, invalid empty/negative/fractional/oversized party, reset", () => scenario(async (page) => {
  await go(page, "services/catering.html");
  const form = page.locator("#catering-form"), guests = form.locator('[name="guests"]');
  await guests.fill("20");
  for (const [type, rate] of [["Буфет", 35000], ["Ширээний үйлчилгээ", 45000], ["Хайрцагт", 25000]]) {
    await form.locator('[name="serviceStyle"][value="' + type + '"]').check();
    assert.match(await page.locator("#catering-price").innerText(), new RegExp(money(20 * rate)));
  }
  for (const count of ["", "-1", "11.5", "501"]) {
    await guests.fill(count);
    assert.equal(await guests.evaluate((el) => el.checkValidity()), false);
    assert.doesNotMatch(await page.locator("#catering-price").innerText(), /₮/);
  }
  await form.locator('[type="reset"]').click();
  await total(page, "#catering-price", 1050000);
  assert.equal(await page.locator("#catering-result").isVisible(), false);
}));

test("Recipe · all ingredients scale with their original unit, invalid quantities blocked, cooking boundaries", () => scenario(async (page) => {
  await go(page, "recipe.html");
  const recipe = json("culture.json").recipes[0];
  const form = page.locator("#recipe-form"), people = page.locator("#recipe-people");
  await page.locator("#recipe-kind").selectOption(recipe.id);
  for (const count of ["2", "8"]) {
    await people.fill(count);
    await form.locator('[type="submit"]').click();
    const rendered = await page.locator("#recipe-result ul li").allTextContents();
    assert.equal(rendered.length, recipe.ingredients.length);
    for (const item of recipe.ingredients) {
      const portion = Math.round(item.amount * Number(count) / recipe.base) + " " + item.unit;
      assert.ok(rendered.some((row) => row.includes(item.name) && row.includes(portion)), item.name + " " + portion);
    }
  }
  for (const count of ["", "-1", "1.5", "31"]) {
    await people.fill(count);
    assert.equal(await people.evaluate((el) => el.checkValidity()), false);
  }
  await go(page, "cooking.html");
  const prev = page.locator("#prev-step"), next = page.locator("#next-step");
  await state(page, "#data-status", "success");
  assert.ok(await prev.isDisabled());
  const steps = Number((await page.locator("#cook-step").innerText()).match(/\/\s*(\d+)/)[1]);
  for (let i = 1; i < steps; i++) await next.click();
  assert.ok(await next.isDisabled());
  await prev.click();
  assert.ok(await next.isEnabled());
  await page.locator("#first-step").click();
  assert.ok(await prev.isDisabled());
}));

test("Booking · browser storage rejects write, no confirmation number or fabricated success", () => scenario(async (page) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "restaurant_bookings") throw new DOMException("test write denied", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await go(page, "booking/index.html");
  const form = page.locator("#booking-form");
  await form.locator('[type="submit"]:enabled').waitFor();
  await bookingFields(form, false);
  await form.locator('[name="date"]').fill("2099-12-07");
  await form.locator('[name="time"]').fill("14:15");
  await form.locator('[type="submit"]').click();
  const result = page.locator("#booking-result");
  await result.waitFor();
  assert.match(await result.innerText(), /чадсангүй|боломжгүй|алдаа|эвдэрсэн/i);
  assert.equal(await result.locator("a").count(), 0);
  assert.equal(await bookingCount(page), 0);
}));

test("Server · public asset MIME, length and matching HEAD/GET metadata", async () => {
  for (const [path, type] of [
    ["/css/site-shell.css", "text/css"], ["/js/lab6.js", "javascript"], ["/data/menu.json", "application/json"],
    ["/img/menu-buuz.webp", "image/webp"], ["/img/buuz.svg", "image/svg+xml"], ["/media/airag.png", "image/png"], ["/fonts/Rubik.woff", "font/woff"],
    ["/fragments/news-notice.html", "text/html"], ["/media/buuz-poster.jpg", "image/jpeg"],
  ]) {
    const get = await fetch(base + path);
    assert.equal(get.status, 200, path);
    assert.ok(get.headers.get("content-type").includes(type), path);
    const bytes = await get.arrayBuffer();
    const head = await fetch(base + path, { method: "HEAD" });
    assert.equal(head.status, 200, path);
    assert.equal(Number(head.headers.get("content-length")), bytes.byteLength, path);
    assert.equal((await head.arrayBuffer()).byteLength, 0, path);
  }
});

test("All six section loaders · actual stalled JSON request times out, then retry succeeds", async () => {
  // Run the independent 10-second waits together. A parked response never reaches the browser.
  const results = await Promise.allSettled(dataCases.map(([group, path, file, status]) => scenario(async (page) => {
    const pattern = "**/data/" + file;
    await page.route(pattern, () => {});
    await go(page, path);
    await state(page, status, "loading");
    try {
      await state(page, status, "error", 16000);
    } catch (error) {
      throw new Error(group + " stalled without reaching error", { cause: error });
    }
    await page.unroute(pattern);
    await page.locator(status + " button").click();
    await state(page, status, "success");
  })));
  const failures = results.filter((result) => result.status === "rejected").map((result) => result.reason.message);
  assert.deepEqual(failures, []);
});

test("Media · each local MP4 has a poster, plays and decodes both a video frame and audio after seek", () => scenario(async (page) => {
  await go(page, "media.html");
  const players = page.locator("video");
  assert.equal(await players.count(), 4);
  for (const player of await players.all()) {
    const info = await player.evaluate(async (video) => {
      const poster = new Image();
      poster.src = video.poster;
      await poster.decode();
      video.muted = true;
      await video.play();
      const seeked = new Promise((resolve) => video.addEventListener("seeked", resolve, { once: true }));
      video.currentTime = Math.min(3, video.duration / 2);
      await seeked;
      await new Promise((resolve) => video.addEventListener("timeupdate", resolve, { once: true }));
      video.pause();
      return {
        path: video.currentSrc, poster: poster.naturalWidth, video: video.videoWidth, audio: video.webkitAudioDecodedByteCount,
        paused: video.paused, time: video.currentTime, preload: video.preload, auto: video.autoplay,
      };
    }, undefined, { timeout: 9000 });
    assert.ok(info.poster > 0 && info.video > 0 && info.audio > 0 && info.paused && info.time > 0, info.path + " " + JSON.stringify(info));
    assert.ok(["metadata", "none"].includes(info.preload) && !info.auto, info.path);
  }
}));

test("Offers · strict amount and guest boundaries, first-order eligibility, delivery zone and expiry date", () => scenario(async (page) => {
  await page.clock.setFixedTime(new Date("2026-11-30T23:58:00+08:00"));
  await go(page, "services/offers.html");
  const form = page.locator("#coupon-form"), result = page.locator("#coupon-result");
  const cases = [
    ["BUUZ10", 30000, 2, false, "pickup", null],
    ["BUUZ10", 30001, 2, false, "pickup", 27001],
    ["EVENT20", 60000, 50, false, "pickup", null],
    ["EVENT20", 60000, 51, false, "pickup", 48000],
    ["FIRST5", 20000, 2, true, "pickup", null],
    ["FIRST5", 25000, 2, false, "pickup", null],
    ["FIRST5", 25000, 2, true, "pickup", 20000],
    ["FREEDEL", 50000, 2, false, "I", null],
    ["FREEDEL", 50001, 2, false, "pickup", null],
    ["FREEDEL", 50001, 2, false, "I", 50001],
  ];
  for (const [code, amount, guests, first, zone, expected] of cases) {
    await form.locator('[name="code"]').fill(code);
    await form.locator('[name="amount"]').fill(String(amount));
    await form.locator('[name="guests"]').fill(String(guests));
    await form.locator('[name="first"]').setChecked(first);
    await form.locator('[name="delivery"]').selectOption(zone);
    await form.locator('[type="submit"]').click();
    const message = await result.innerText();
    if (expected === null) {
      assert.match(message, /нөхцөл хангагдаагүй/i, code + ", " + amount + ", " + guests);
      assert.equal(await result.locator("a").count(), 0);
    } else {
      assert.match(message, new RegExp(money(expected)), code + ", " + amount + ", " + guests);
      assert.equal(await result.locator("a").count(), 1);
    }
  }
  await page.clock.setFixedTime(new Date("2026-12-01T00:01:00+08:00"));
  await form.locator('[type="submit"]').click();
  assert.match(await result.innerText(), /дууссан/i);
}));
