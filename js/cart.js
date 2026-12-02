"use strict";

// Нүүр, цэс, багц, захиалга ижил каталог болон үнийн дүрэм хэрэглэнэ.
window.RestaurantCart = (() => {
  const menuURL = new URL("../data/menu.json", document.currentScript.src);
  const cartKey = "khukh_cart_v1";
  const optionsKey = "khukh_cart_options_v1";
  const limit = 20;
  let pendingMenu;
  let catalog;

  const zones = {
    pickup: {fee: 0, min: 0},
    I: {fee: 3000, min: 25000, time: "30–40 мин"},
    II: {fee: 5000, min: 30000, time: "40–55 мин"},
    III: {fee: 7000, min: 35000, time: "55–70 мин"},
    IV: {fee: null, min: 50000, time: "60–90 мин"}
  };
  const offers = {
    BUUZ10: {title: "Хоолны үнийн 10%", condition: "Хоолны дүн 30,000₮-өөс дээш", until: "2026-12-31"},
    FREEDEL: {title: "Хүргэлт үнэгүй", condition: "I–III бүс, 50,000₮-өөс дээш, төлбөртэй хүргэлт", until: "2026-11-30"},
    EVENT20: {title: "Арга хэмжээний 20%", condition: "50-аас дээш зочин", until: "2026-12-15"},
    FIRST5: {title: "Анхны захиалгын 5,000₮", condition: "Анхны захиалгын хоолны дүн 20,000₮-өөс дээш", until: "2026-12-31"}
  };
  const money = value => value.toLocaleString("en-US") + "₮";
  const day = new Intl.DateTimeFormat("sv-SE", {timeZone: "Asia/Ulaanbaatar"});

  function validateMenu(data) {
    if (!data || !Array.isArray(data.items) || !Array.isArray(data.seasonal)) throw Error("Цэсийн бүтэц буруу.");
    const sets = data.sets ?? [];
    if (!Array.isArray(sets)) throw Error("Багцын бүтэц буруу.");
    const ids = new Set();
    for (const item of [...data.items, ...sets]) {
      if (!item || typeof item.id !== "string" || !/^[a-z0-9-]+$/.test(item.id) || ids.has(item.id) ||
          typeof item.name !== "string" || !item.name.trim() || !Number.isSafeInteger(item.price) || item.price <= 0) {
        throw Error("Нэр, дугаар эсвэл үнэ буруу.");
      }
      ids.add(item.id);
    }
    for (const food of data.items) {
      if (![food.serving, food.type, food.ingredients, food.allergens].every(v => typeof v === "string" && v.trim())) {
        throw Error("Хоолны мэдээлэл дутуу.");
      }
    }
    for (const set of sets) {
      if (!Number.isSafeInteger(set.capacity) || set.capacity < 1 || !Array.isArray(set.contents) || !set.contents.length ||
          !set.contents.every(id => data.items.some(item => item.id === id))) throw Error("Багцын орц, багтаамж буруу.");
    }
    for (const row of data.seasonal) {
      if (!row || ![row.season, row.title, row.text].every(v => typeof v === "string")) throw Error("Улирлын мэдээлэл буруу.");
    }
    catalog = new Map([...data.items, ...sets].map(item => [item.id, item]));
    return {...data, sets};
  }

  function load() {
    if (!pendingMenu) {
      pendingMenu = fetch(menuURL, {signal: AbortSignal.timeout(10000)}).then(response => {
        if (!response.ok || !/^application\/json(?:\s*;|$)/i.test(response.headers.get("Content-Type") || "")) {
          throw Error("Цэсийн мэдээллийг татаж чадсангүй.");
        }
        return response.json();
      }).then(validateMenu).catch(error => { pendingMenu = null; throw error; });
    }
    return pendingMenu;
  }

  function read(key, fallback) {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    try { return JSON.parse(raw); } catch { return fallback; }
  }
  function lines() {
    if (!catalog) throw Error("Цэсийг ачаалж дууссаны дараа оролдоно уу.");
    const stored = read(cartKey, []);
    const result = new Map();
    for (const entry of Array.isArray(stored) ? stored : []) {
      const item = catalog.get(entry?.id);
      if (!item || !Number.isSafeInteger(entry.quantity) || entry.quantity <= 0) continue;
      const current = result.get(item.id)?.quantity || 0;
      result.set(item.id, {id: item.id, name: item.name, price: item.price, quantity: Math.min(limit, current + entry.quantity)});
    }
    return [...result.values()];
  }

  function change(id, delta) {
    const item = catalog?.get(id);
    if (!item || !Number.isSafeInteger(delta)) throw Error("Хоол эсвэл тоо ширхэг буруу.");
    const rows = lines();
    const row = rows.find(entry => entry.id === id);
    const quantity = Math.max(0, Math.min(limit, (row?.quantity || 0) + delta));
    if (row) row.quantity = quantity;
    else if (quantity) rows.push({id, name: item.name, price: item.price, quantity});
    localStorage.setItem(cartKey, JSON.stringify(rows.filter(entry => entry.quantity)));
    window.dispatchEvent(new Event("cartchange"));
    return quantity;
  }
  function preferences() {
    const saved = read(optionsKey, {}) || {};
    return {
      coupon: typeof saved.coupon === "string" ? saved.coupon.trim().toUpperCase().slice(0,20) : "",
      delivery: ["I","II","III"].includes(saved.delivery) ? saved.delivery : "pickup"
    };
  }
  function setPreferences(changes) {
    const next = {...preferences(), ...changes};
    next.coupon = String(next.coupon || "").trim().toUpperCase().slice(0,20);
    if (!["pickup","I","II","III"].includes(next.delivery)) throw Error("Хүргэлтийн бүс буруу.");
    localStorage.setItem(optionsKey, JSON.stringify(next));
    window.dispatchEvent(new Event("cartchange"));
  }
  function clear() {
    localStorage.removeItem(cartKey);
    localStorage.removeItem(optionsKey);
    window.dispatchEvent(new Event("cartchange"));
  }

  function expired(code) { return day.format(new Date()) > offers[code].until; }

  // Тооцоолуур болон бодит демо сагс нэг томьёогоор тооцно. Хүргэлтэд давхар хямдрал өгөхгүй.
  function pricing({subtotal, coupon = "", delivery = "pickup", guests, first}) {
    if (!Number.isSafeInteger(subtotal) || subtotal < 0) throw Error("Хоолны дүн буруу.");
    const zone = zones[delivery];
    const validDelivery = Boolean(zone && zone.fee !== null && subtotal >= zone.min);
    const deliveryMessage = validDelivery ? "" : zone && zone.fee !== null
      ? delivery + " бүсэд хамгийн багадаа " + money(zone.min) + " хоол сонгоно уу."
      : "Хүргэлтийн төлбөрийг урьдчилан баталгаажуулах шаардлагатай.";
    const free = (delivery === "I" || delivery === "II") && subtotal > 80000;
    const deliveryFee = free ? 0 : (zone?.fee || 0);
    const code = String(coupon).trim().toUpperCase();
    let discount = 0;
    let couponMessage = "";
    if (code) {
      const offer = Object.hasOwn(offers, code) ? offers[code] : null;
      if (!offer) couponMessage = "Купон код хүчингүй.";
      else if (expired(code)) couponMessage = "Хугацаа дууссан · " + offer.until;
      else {
        if (code === "BUUZ10" && subtotal > 30000) discount = Math.round(subtotal * 0.1);
        if (code === "EVENT20" && Number.isInteger(Number(guests)) && Number(guests) > 50) discount = Math.round(subtotal * 0.2);
        if (code === "FIRST5" && first === true && subtotal > 20000) discount = 5000;
        if (code === "FREEDEL" && validDelivery && subtotal > 50000) discount = deliveryFee;
        couponMessage = discount ? code + " · " + offer.title : "Купоны нөхцөл хангагдаагүй · " + offer.condition;
      }
    }
    return {subtotal, deliveryFee, discount, total: subtotal + deliveryFee - discount,
      validCoupon: !code || discount > 0, couponMessage, validDelivery, deliveryMessage};
  }
  function quote(options = {}) {
    const subtotal = lines().reduce((sum, row) => sum + row.quantity * row.price, 0);
    return pricing({...preferences(), ...options, subtotal});
  }
  window.addEventListener("storage", event => {
    if ([null, cartKey, optionsKey].includes(event.key)) window.dispatchEvent(new Event("cartchange"));
  });
  return {load, lines, change, clear, preferences, setPreferences, quote, pricing, offers, expired, zones, limit};
})();
