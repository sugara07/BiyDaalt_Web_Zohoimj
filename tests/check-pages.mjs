import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdir, readFile} from "node:fs/promises";
const base = process.env.SMOKE_BASE;
if (!base?.endsWith("/")) throw Error("SMOKE_BASE must end in /");
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {channel:"chrome"});
try {
  const ctx = await browser.newContext({timezoneId:"Asia/Ulaanbaatar"});
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const width of [360,768,1280]) {
    await page.setViewportSize({width,height:900});
    const response = await page.goto(base, {waitUntil:"networkidle"});
    assert.equal(response.status(),200);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator("html").getAttribute("data-hosting"),"pages");
    assert.ok(await page.locator(".hero-art img").evaluate(el => el.naturalWidth >= 1000));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.EVIDENCE_DIR) {
      await mkdir(process.env.EVIDENCE_DIR,{recursive:true});
      await page.screenshot({path:process.env.EVIDENCE_DIR+"/home-"+width+".png"});
    }
    await page.locator(".hero-art figcaption a").click({timeout: 5000});
    assert.equal(new URL(page.url()).pathname, new URL("menu/dish.html",base).pathname);
    assert.equal(new URL(page.url()).searchParams.get("id"), "buuz");
    console.log("PASS project homepage and dish link",width);
  }
  if (process.env.LIVE_PAGES === "1") {
    const folders = ["","booking","menu","services","visit"];
    const {readdir} = await import("node:fs/promises");
    let count = 0;
    for (const width of [360,768,1280]) {
      await page.setViewportSize({width,height:900});
      for (const folder of folders) {
        for (const name of await readdir(new URL("../"+folder+"/",import.meta.url))) {
          if (!name.endsWith(".html")) continue;
          const path = [folder,name].filter(Boolean).join("/");
          const res = await page.goto(base+path,{waitUntil:"load"});
          assert.equal(res.status(),200,path);
          if (path === "menu/index.html") await page.locator('#data-status[data-state="success"]').waitFor();
          await page.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all([...document.images].map(img => {img.loading="eager";return img.decode().catch(()=>{});}));
          });
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1 &&
            [...document.images].every(img => img.naturalWidth>0)),path+" at "+width);
          count++;
        }
      }
    }
    assert.equal(count,93);
    await page.goto(base,{waitUntil:"networkidle"});
    const unit = await page.locator('.food-card[data-food-id="buuz"] .price').innerText();
    await page.getByRole("button",{name:"Бууз нэмэх",exact:true}).first().click();
    assert.ok((await page.locator("#cart-total").innerText()).includes(unit));
    await page.getByRole("button",{name:"Бууз хасах",exact:true}).first().click();
    console.log("PASS 31 public HTTPS pages at 360, 768 and 1280 px; actual listed price matches the cart");
    for (const asset of ["media/buuz.mp4","media/huushuur.mp4","media/shimiin%20arhi.mp4","media/tagaanidee.mp4"]) {
      const response=await fetch(base+asset,{headers:{Range:"bytes=0-7"}});
      assert.equal(response.status,206,asset);
      assert.equal((await response.arrayBuffer()).byteLength,8,asset);
    }
    console.log("PASS all four public MP4 byte-range requests");
  }
  const catalog = JSON.parse(await readFile(new URL("../data/menu.json",import.meta.url)));
  catalog.items.find(item => item.id === "buuz").price = 10000;
  await page.route("**/data/menu.json", req => req.fulfill({json:catalog}));
  await page.goto(base,{waitUntil:"networkidle"});
  const card = page.locator('.food-card[data-food-id="buuz"]');
  assert.match(await card.locator(".price").innerText(),/10,000₮/);
  await card.locator(".food-detail-btn").click();
  assert.match(await page.locator("#modalPrice").innerText(),/10,000₮/);
  await page.keyboard.press("Escape");
  assert.match(await page.locator('.lab5-card[data-food-id="buuz"]').innerText(),/10,000₮/);
  await page.getByRole("button",{name:"Бууз нэмэх",exact:true}).first().click({clickCount:1});
  await page.getByRole("button",{name:"Бууз нэмэх",exact:true}).first().click();
  assert.match(await page.locator("#cart-total").innerText(),/20,000₮/);
  await page.goto(base+"menu/compare.html",{waitUntil:"networkidle"});
  assert.match(await page.locator('tr[data-food-id="buuz"]').innerText(),/10,000₮/);
  await page.goto(base+"menu/dish.html?id=buuz",{waitUntil:"networkidle"});
  assert.match(await page.locator(".dish-price").innerText(),/10,000₮/);
  await page.goto(base+"news.html",{waitUntil:"networkidle"});
  assert.equal(await page.locator("#newsStatus").getAttribute("data-state"),"success");
  assert.equal(await page.locator("#postStatus").getAttribute("data-state"),"static");
  assert.ok(await page.locator("#sendFeedback").isDisabled());
  await page.goto(base+"booking/index.html",{waitUntil:"networkidle"});
  const f=page.locator("#booking-form");
  await f.locator('[name="name"]').fill("Демо");
  await f.locator('[name="phone"]').fill("00000000");
  await f.locator('[name="guests"]').fill("2");
  await f.locator('[name="date"]').fill("2099-12-07");
  await f.locator('[name="time"]').fill("14:00");
  await f.locator('[type="submit"]').click();
  await page.locator("#booking-result a").click();
  assert.equal(new URL(page.url()).pathname,new URL("booking/manage.html",base).pathname);
  await page.locator("#manage-delete").waitFor({state:"visible"});
  assert.match(await page.locator("#manage-result").innerText(),/20,000₮/);
  assert.deepEqual(errors,[]);
  console.log("PASS project-prefixed booking and lookup, catalogue mutation, static GET and feedback status");
} finally { await browser.close(); }
