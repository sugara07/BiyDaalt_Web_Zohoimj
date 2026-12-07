"use strict";

(async function () {
  const form = document.getElementById("booking-form");
  if (!form) return;
  const menu = document.getElementById("menu");
  const compact = document.getElementById("booking-foods");
  const result = document.getElementById("booking-result");
  const submit = form.querySelector('[type="submit"]');
  const cart = window.RestaurantCart;
  const money = n => n.toLocaleString("en-US") + "₮";
  const panel = document.createElement("section");
  panel.className = "cart-review";
  panel.setAttribute("aria-labelledby", "cart-heading");
  panel.innerHTML = `
    <h2 id="cart-heading">Таны сагс</h2><div id="cart-lines"></div><div id="cart-extra"></div>
    <div class="cart-fields"><label>Хоол авах хэлбэр
      <select id="cart-delivery"><option value="pickup">Ресторанд · 0₮</option><option value="I">Хүргэлт · I бүс</option><option value="II">Хүргэлт · II бүс</option><option value="III">Хүргэлт · III бүс</option></select>
    </label><label>Купон код <input id="cart-coupon" type="text" maxlength="20" autocomplete="off"></label></div>
    <p>Хоолны дүн <strong id="cart-subtotal"></strong> · Хүргэлт <strong id="cart-delivery-fee"></strong> · Хөнгөлөлт <strong id="cart-discount"></strong></p>
    <p id="cart-conditions" role="status"></p><h3 id="cart-total" aria-live="polite"></h3>
    <button type="button" class="btn" id="save-foods" hidden>Хоолны захиалга хадгалах</button>
    <p id="cart-status" role="status">Цэсийг ачаалж байна…</p>`;
  (menu.querySelector(".wrap") || menu).append(panel);
  const byId = id => document.getElementById(id);
  const coupon = byId("cart-coupon"), delivery = byId("cart-delivery");
  const feedback = byId("cart-status"), save = byId("save-foods");
  const controls = [];
  let editingId = null;
  let submitted = false;

  function bookings() {
    const rows = JSON.parse(localStorage.getItem("restaurant_bookings") || "[]");
    if (!Array.isArray(rows)) throw Error("Захиалгын бүртгэлийг уншиж чадсангүй.");
    return rows;
  }
  function addControls(parent, item) {
    const box = document.createElement("div");
    box.className = "cart-controls";
    box.dataset.itemId = item.id;
    const count = document.createElement("output");
    const buttons = [-1, 1].map(delta => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = delta === 1 ? "+" : "−";
      button.dataset.cartChange = String(delta);
      button.setAttribute("aria-label", item.name + (delta === 1 ? " нэмэх" : " хасах"));
      button.addEventListener("click", () => {
        try { cart.change(item.id, delta); }
        catch { feedback.textContent = "Сагсыг браузерт хадгалж чадсангүй."; }
      });
      return button;
    });
    box.append(buttons[0], count, buttons[1]);
    parent.append(box);
    controls.push({id: item.id, count, minus: buttons[0], plus: buttons[1]});
  }
  function recalculate() {
    let first = false;
    try {
      const records = bookings();
      const firstId = localStorage.getItem("restaurant_first_order") || records[0]?.id;
      first = !firstId || firstId === editingId;
    } catch { /* Буруу бүртгэлд хөнгөлөлт өгөхгүй. */ }
    return cart.quote({guests: Number(form.elements.guests.value), first});
  }
  function render() {
    const lines = cart.lines();
    const options = cart.preferences();
    const quote = recalculate();
    coupon.value = options.coupon;
    delivery.value = options.delivery;
    byId("cart-lines").replaceChildren(...lines.map(item => {
      const line = document.createElement("p");
      line.textContent = item.name + " × " + item.quantity + " · " + money(item.price * item.quantity);
      return line;
    }));
    if (!lines.length) byId("cart-lines").textContent = "Хоол сонгоогүй байна.";
    for (const control of controls) {
      const quantity = lines.find(row => row.id === control.id)?.quantity || 0;
      if (control.extra) control.extra.hidden = !quantity;
      control.count.value = String(quantity);
      control.minus.disabled = !quantity;
      control.plus.disabled = quantity === cart.limit;
    }
    byId("cart-subtotal").textContent = money(quote.subtotal);
    byId("cart-delivery-fee").textContent = money(quote.deliveryFee);
    byId("cart-discount").textContent = money(quote.discount);
    byId("cart-total").textContent = "Нийт үнэ: " + money(quote.total);
    byId("cart-conditions").textContent = [quote.couponMessage, quote.deliveryMessage].filter(Boolean).join(" · ");
    const preview = byId("order-preview");
    if (preview) {
      const f = form.elements;
      preview.textContent = [f.date.value, f.time.value, f.guests.value && f.guests.value + " хүн",
        f.area.selectedOptions[0]?.value && f.area.selectedOptions[0].textContent].filter(Boolean).join(" · ");
    }
  }
  function snapshot() {
    const quote = recalculate();
    if (!quote.validDelivery) throw Error(quote.deliveryMessage);
    if (!quote.validCoupon) throw Error(quote.couponMessage + " · Кодоо засах эсвэл арилгана уу.");
    const {subtotal, deliveryFee, discount, total} = quote;
    return {foods: cart.lines(), ...cart.preferences(), subtotal, deliveryFee, discount, total};
  }
  function saveRecords(rows) {
    try { localStorage.setItem("restaurant_bookings", JSON.stringify(rows)); }
    catch { throw Error("Захиалгыг браузерт хадгалж чадсангүй."); }
  }
  try {
    const [data, ready] = await Promise.all([cart.load(), Reservation.setupBookingForm(form)]);
    if (!data.items.length) throw Error("Цэс хоосон байна.");
    if (ready) submit.disabled = false;
    const records = [...data.items, ...data.sets];
    if (compact) {
      for (const item of records) {
        const article = document.createElement("article"), title = document.createElement("strong");
        title.textContent = item.name + " · " + money(item.price);
        article.append(title); addControls(article, item); compact.append(article);
      }
      const url = new URL(location.href);
      if (url.searchParams.has("food")) {
        const item = data.items.find(row => row.id === url.searchParams.get("food"));
        if (item) cart.change(item.id, 1);
        url.searchParams.delete("food");
        history.replaceState(null, "", url);
      }
    } else {
      const table = menu.querySelector("table");
      const header = document.createElement("th");
      header.scope = "col"; header.textContent = "Сагс"; table?.tHead?.rows[0].append(header);
      for (const el of menu.querySelectorAll("[data-food-id]")) {
        const item = records.find(row => row.id === el.dataset.foodId);
        if (!item) continue;
        if (el.tagName === "TR") {
          el.cells[0].textContent = item.name;
          el.cells[1].textContent = item.serving;
          el.cells[2].textContent = money(item.price);
        } else {
          const photo = el.querySelector("img");
          if (item.image) {
            photo.src = new URL(item.image, new URL("data/menu.json", document.baseURI)).href;
            photo.alt = item.imageAlt || item.name;
          }
          el.querySelector("figcaption span").textContent = item.name;
          el.querySelector(".price").textContent = money(item.price);
          el.querySelector("p").textContent = item.serving + " · " + item.ingredients;
        }
        addControls(el.tagName === "TR" ? el.insertCell() : el, item);
      }
    }
    if (!compact) {
      for (const item of records.filter(row => !controls.some(control => control.id === row.id))) {
        const row = document.createElement("div");
        row.append(item.name); byId("cart-extra").append(row);
        addControls(row, item);
        controls.at(-1).extra = row;
      }
    }
    feedback.textContent = "";
    render();
  } catch (error) {
    submit.disabled = true;
    feedback.textContent = "Сагсыг нээж чадсангүй. " + error.message + " ";
    const retry = document.createElement("button");
    retry.type = "button"; retry.textContent = "Дахин ачаалах";
    retry.onclick = () => location.reload(); feedback.append(retry);
    return;
  }
  window.addEventListener("cartchange", render);
  for (const [node, key, eventName] of [[coupon,"coupon","input"], [delivery,"delivery","change"]]) {
    node.addEventListener(eventName, () => {
      try { cart.setPreferences({[key]:node.value}); }
      catch { feedback.textContent = "Сагсны сонголтыг хадгалж чадсангүй."; }
    });
  }
  form.addEventListener("input", event => {
    submitted = false;
    // Cart controls save their own values and then trigger cartchange.
    if (!panel.contains(event.target)) render();
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (submitted || !form.reportValidity()) return;
    result.hidden = false;
    const values = Object.fromEntries(new FormData(form));
    const checked = Reservation.checkForm(form);
    if (checked.error) { result.textContent = checked.error; return; }
    if (values.name.trim().length < 2 || values.phone.replace(/\D/g, "").length < 6) {
      result.textContent = "Нэрээ бүтэн бичиж, утсандаа дор хаяж 6 цифр оруулна уу."; return;
    }
    let order;
    try {
      const rows = bookings();
      editingId = null;
      order = {...snapshot(), id: crypto.randomUUID(), name: values.name.trim(), phone: values.phone.trim(),
        date: values.date, time: values.time, guests: values.guests, roomId: checked.room.id, area: checked.room.name,
        zone: values.zone, birthday: Boolean(values.bday), note: values.note || ""};
      saveRecords([...rows, order]);
    } catch (error) {
      result.textContent = "Захиалга үүсгэж чадсангүй. " + error.message; return;
    }
    submitted = true;
    editingId = order.foods.length ? null : order.id;
    save.hidden = !editingId;
    const link = document.createElement("a");
    const lookupURL = new URL(compact ? "manage.html" : "booking/manage.html", document.baseURI);
    lookupURL.searchParams.set("id", order.id);
    link.href = lookupURL.href;
    link.textContent = "Энэ захиалгыг шалгах";
    result.replaceChildren("Демо захиалга хадгалагдлаа. Дугаар: #" + order.id + " · " + money(order.total) + ". ", link);
    try { cart.clear(); } catch { feedback.textContent = "Захиалга хадгалагдсан. Сагсыг цэвэрлэж чадсангүй."; }
  });
  save.addEventListener("click", () => {
    if (!editingId) return;
    try {
      const rows = bookings(), order = rows.find(row => row?.id === editingId);
      if (!order) throw Error("Демо захиалга олдсонгүй.");
      if (!cart.lines().length) throw Error("Эхлээд хоолоо сонгоно уу.");
      Object.assign(order, snapshot()); saveRecords(rows);
      editingId = null; save.hidden = true; cart.clear();
      feedback.textContent = "Хоолны захиалга хадгалагдлаа. Нийт " + money(order.total);
    } catch (error) { feedback.textContent = error.message; }
  });
})();

// Холбоо барих маягтын HTML шалгалтыг браузер дээр туршина.
const contactForm = document.getElementById("contact-form");
if (contactForm) {
    contactForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const {name, message, subject: topic} = contactForm.elements;
        if (name.value.trim().length < 2 || message.value.trim().length < 10) {
            document.getElementById("contact-result").textContent = "Нэр, саналаа хоосон зайгүй бүтэн бичнэ үү.";
            return;
        }
        const subject = topic.value;
        const result = document.getElementById("contact-result");
        result.textContent = subject + " сэдвийн маягт шалгагдлаа. Таны бичсэн мэдээллийг энэ хуудсанд хадгалаагүй.";
    });
    contactForm.querySelector('button[type="submit"]').disabled = false;
}


// Хоолны зургийг дарахад дэлгэрэнгүй мэдээлэл харуулах
document.addEventListener("DOMContentLoaded", function () {
    const modal = document.getElementById("foodModal");
    const closeButton = document.getElementById("closeModal");
    const modalImg = document.getElementById("modalImg");
    const modalTitle = document.getElementById("modalTitle");
    const modalDescription = document.getElementById("modalDescription");
    const modalPrice = document.getElementById("modalPrice");

    if (!modal || !closeButton) return;

    let previousFocus = null;

    function openFood(card, image) {
        previousFocus = document.activeElement;
        modalImg.src = image.getAttribute("src");
        modalImg.alt = image.alt;
        modalTitle.textContent = card.querySelector("figcaption span").textContent.trim();
        modalDescription.textContent = card.querySelector("p").textContent;
        modalPrice.textContent = card.querySelector(".price").textContent.trim();
        modal.hidden = false;
        closeButton.focus();
    }

    function closeFood() {
        modal.hidden = true;
        if (previousFocus && typeof previousFocus.focus === "function") {
            previousFocus.focus();
        }
    }

    document.querySelectorAll("#menu .food-card").forEach(function (card) {
        const image = card.querySelector("img");
        if (!image) return;
        image.style.cursor = "pointer";
        image.addEventListener("click", function () {
            openFood(card, image);
        });

        // Гараас удирдахад зориулсан товч
        const button = document.createElement("button");
        button.type = "button";
        button.className = "food-detail-btn";
        button.textContent = "Дэлгэрэнгүй харах";
        button.addEventListener("click", function () {
            openFood(card, image);
        });
        card.querySelector("p").after(button);
    });

    closeButton.addEventListener("click", closeFood);

    modal.addEventListener("click", function (event) {
        if (event.target === modal) closeFood();
    });

    document.addEventListener("keydown", function (event) {
        if (modal.hidden) return;
        if (event.key === "Escape") closeFood();
        if (event.key === "Tab") {
            event.preventDefault();
            closeButton.focus();
        }
    });
});
