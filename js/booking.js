"use strict";
// Гишүүн 3: ширээний захиалгын демо, сервер ашиглахгүй.
document.addEventListener("DOMContentLoaded", async function () {
  const page = document.body.dataset.page;
  if (page === "manage") {
    setupBookingLookup();
    return;
  }

  const status = document.getElementById("data-status");
  const list = document.querySelector("#booking-summary, #seat-options, #booking-faq-list");
  status.dataset.state = "loading";
  let data;
  try {
    const response = await fetch("../data/booking.json");
    if (!response.ok) throw new Error("HTTP " + response.status);
    data = await response.json();
    if (!Array.isArray(data.areas) || !Array.isArray(data.faqs)) throw new Error("Өгөгдөл дутуу");
    if (data.areas.some(area => !area || typeof area.name !== "string" ||
        !Number.isInteger(area.capacity) || area.capacity < 1) ||
        data.faqs.some(row => !row || typeof row.q !== "string" || typeof row.a !== "string")) {
      throw new Error("Захиалгын өгөгдөл буруу");
    }
    const rows = page === "faq" ? data.faqs : data.areas;
    if (!rows.length) {
      list?.replaceChildren();
      status.dataset.state = "empty";
      status.textContent = "Өгөгдөл хоосон байна.";
      return;
    }
    status.dataset.state = "success";
    status.textContent = "Мэдээлэл амжилттай ачааллаа.";
  } catch (error) {
    list?.replaceChildren();
    status.dataset.state = "error";
    status.textContent = "Мэдээлэл ачаалахад алдаа гарлаа";
    const retry = document.createElement("button");
    retry.type = "button"; retry.textContent = "Дахин ачаалах";
    retry.addEventListener("click", () => location.reload());
    status.append(" ", retry);
    return;
  }

  function appendParagraph(root, text) {
    const p = document.createElement("p");
    p.textContent = text;
    root.appendChild(p);
  }
  if (page === "index") {
    const form = document.getElementById("booking-form");
    const fields = form.elements;
    const params = new URLSearchParams(location.search);
    if (params.get("date") >= fields.date.min) fields.date.value = params.get("date");
    if (params.has("time")) fields.time.value = params.get("time");
    const guests = Number(params.get("guests"));
    if (Number.isInteger(guests) && guests >= 1 && guests <= 24) fields.guests.value = guests;
    function refreshTables() {
      const selected = fields.area.value;
      fields.area.replaceChildren();
      for (const area of data.areas) {
        if (fields.guests.validity.valid && area.capacity >= Number(fields.guests.value)) {
          fields.area.add(new Option(area.name, area.name));
        }
      }
      if ([...fields.area.options].some(option => option.value === selected)) fields.area.value = selected;
    }
    fields.guests.addEventListener("input", refreshTables);
    refreshTables();
    if (data.areas.some(area => area.name === params.get("area") && area.capacity >= Number(fields.guests.value))) {
      fields.area.value = params.get("area");
    }
    try {
      const response = await fetch("../data/menu.json");
      if (!response.ok) throw new Error("HTTP " + response.status);
      const menu = await response.json();
      if (!Array.isArray(menu.items)) throw new Error("Цэсийн формат буруу");
      document.dispatchEvent(new CustomEvent("booking-ready", {detail: menu.items}));
    } catch {
      status.dataset.state = "error";
      status.textContent = "Хоолны цэс ачаалагдсангүй. Хуудсыг дахин ачаална уу.";
      return;
    }
    const target = document.getElementById("booking-summary");
    target.replaceChildren();
    data.areas.forEach(function (area) {
      const article = document.createElement("article");
      const heading = document.createElement("strong");
      heading.textContent = area.name + " · " + area.capacity + " хүн";
      article.append(heading);
      appendParagraph(article, area.desc);
      target.appendChild(article);
    });
  }
  if (page === "seating") {
    const container = document.getElementById("seat-options");
    const output = document.getElementById("seat-result");
    const guests = document.getElementById("seat-guests");
    function refreshSeats() {
      for (const button of container.querySelectorAll("button")) {
        button.disabled = !guests.validity.valid || Number(guests.value) > Number(button.dataset.capacity);
        button.setAttribute("aria-pressed", "false");
      }
      output.textContent = guests.validity.valid ? "Хүрэлцэх ширээг сонгоно уу." : "1–24 хүн оруулна уу.";
    }
    guests.addEventListener("input", refreshSeats);
    data.areas.forEach(function (area) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "project-pick";
      button.dataset.capacity = area.capacity;
      button.setAttribute("aria-pressed", "false");
      button.textContent = area.name + " · " + area.capacity + " хүн — " + area.desc;
      button.addEventListener("click", function () {
        container.querySelectorAll("button").forEach(function (other) {
          other.setAttribute("aria-pressed", "false");
        });
        button.setAttribute("aria-pressed", "true");
        output.textContent = "Сонгосон хэсэг: " + area.name + ". Бодит сул суудлын баталгаа биш.";
        const link = document.createElement("a");
        link.href = "index.html?" + new URLSearchParams({area: area.name, guests: guests.value}) + "#book";
        link.textContent = "Энэ ширээгээр үргэлжлүүлэх";
        output.append(" ", link);
      });
      container.appendChild(button);
    });
    refreshSeats();
  }
  if (page === "group") {
    const form = document.getElementById("group-booking-form");
    const answer = document.getElementById("group-answer");
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const count = Number(form.elements.count.value);
      const budget = Number(form.elements.budget.value);
      const type = form.elements.type.value;
      if (count < 5 || count > 80 || budget < 10000 || budget > 150000) {
        answer.textContent = "Өгөгдлийн хязгаарыг шалгана уу.";
        return;
      }
      answer.textContent = type + ": " + count + " зочин × " +
        budget.toLocaleString("en-US") + "₮ = " + (count * budget).toLocaleString("en-US") +
        "₮. Энэ бол зөвхөн төсвийн үржвэр, захиалга илгээгээгүй.";
    });
    form.querySelector('button[type="submit"]').disabled = false;
    form.addEventListener("input", () => {
      if (form.checkValidity()) form.requestSubmit();
      else answer.textContent = "Тоо, төсвийн хязгаарыг шалгана уу.";
    });
  }
  if (page === "faq") {
    const input = document.getElementById("booking-faq-query");
    const target = document.getElementById("booking-faq-list");
    function drawFaq() {
      target.replaceChildren();
      const query = input.value.trim().toLowerCase();
      const rows = data.faqs.filter(function (item) {
        return (item.q + " " + item.a).toLowerCase().includes(query);
      });
      if (!rows.length) { appendParagraph(target, "Тохирох асуулт олдсонгүй."); return; }
      rows.forEach(function (item) {
        const details = document.createElement("details");
        const summary = document.createElement("summary");
        summary.textContent = item.q;
        details.append(summary);
        appendParagraph(details, item.a);
        target.append(details);
      });
    }
    input.addEventListener("input", drawFaq);
    drawFaq();
  }
});

// Дугаараар хайх, устгах үйлдэл зөвхөн браузерын хадгалалтыг ашиглана.
function setupBookingLookup() {
  const form = document.getElementById("manage-booking-form");
  const input = form.elements.id;
  const result = document.getElementById("manage-result");
  const removeButton = document.getElementById("manage-delete");
  let selectedId = null;

  function getBookings() {
    const records = JSON.parse(localStorage.getItem("restaurant_bookings") || "[]");
    if (!Array.isArray(records)) throw new Error("Мэдээлэл буруу байна.");
    return records;
  }

  function clearSelection() {
    selectedId = null;
    removeButton.hidden = true;
  }

  function showBooking() {
    clearSelection();
    const id = input.value.trim().replace(/^#\s*/, "");
    if (!id) {
      result.textContent = "Захиалгын дугаараа оруулна уу.";
      return;
    }

    try {
      const item = getBookings().find(function (record) { return record?.id === id; });
      if (!item) {
        result.textContent = "Энэ браузерт ийм дугаартай захиалга олдсонгүй.";
        return;
      }

      selectedId = id;
      result.textContent = "Дугаар: #" + item.id + " · " + item.date + " " + item.time + " · " + item.guests + (item.area ? " · " + item.area : "");
      if (item.foods?.length && Number.isFinite(item.total)) {
        result.append(" · Хоолны нийт үнэ: " + item.total.toLocaleString("en-US") + "₮");
      }
      removeButton.hidden = false;
    } catch (error) {
      result.textContent = "Хадгалсан мэдээллийг уншиж чадсангүй.";
    }
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    showBooking();
  });
  input.addEventListener("input", function () {
    clearSelection();
    result.textContent = "Дугаараа оруулаад хайна уу.";
  });
  removeButton.addEventListener("click", function () {
    if (!selectedId || !window.confirm("Энэ браузер дахь сонгосон бүртгэлийг устгах уу?")) return;

    try {
      const records = getBookings();
      const remaining = records.filter(function (item) { return item?.id !== selectedId; });
      if (remaining.length === records.length) {
        showBooking();
        return;
      }

      localStorage.setItem("restaurant_bookings", JSON.stringify(remaining));
      result.textContent = "Демо захиалгыг энэ браузераас устгалаа.";
      clearSelection();
    } catch (error) {
      result.textContent = "Захиалгыг устгаж чадсангүй.";
    }
  });

  form.querySelector('button[type="submit"]').disabled = false;
  const id = new URLSearchParams(window.location.search).get("id");
  if (id) {
    input.value = id;
    showBooking();
  }
}
