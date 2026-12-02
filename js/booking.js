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
  let rooms = [];
  let faqs = [];
  try {
    if (page === "faq") {
      const data = await Reservation.readJSON("../data/booking.json");
      if (!Array.isArray(data?.faqs) || data.faqs.some(row =>
        !row || typeof row.q !== "string" || typeof row.a !== "string")) throw new Error("Асуултын бүтэц буруу.");
      faqs = data.faqs;
    } else if (page !== "group") {
      rooms = (await Reservation.load()).spaces;
    }
    if (page !== "group" && !(page === "faq" ? faqs : rooms).length) {
      list?.replaceChildren();
      status.dataset.state = "empty";
      status.textContent = "Өгөгдөл хоосон байна.";
      return;
    }
    status.dataset.state = "success";
    status.textContent = page === "group" ? "Төсөв тооцоход бэлэн." : "Мэдээлэл амжилттай ачааллаа.";
  } catch {
    list?.replaceChildren();
    Reservation.showError(status);
    return;
  }

  function appendParagraph(root, text) {
    const p = document.createElement("p");
    p.textContent = text;
    root.appendChild(p);
  }
  if (page === "index") {
    const target = document.getElementById("booking-summary");
    target.replaceChildren();
    rooms.forEach(function (area) {
      const article = document.createElement("article");
      const heading = document.createElement("strong");
      heading.textContent = area.name + " · " + area.capacity + " хүн";
      article.append(heading);
      appendParagraph(article, area.tableType + " · " + area.purpose);
      target.appendChild(article);
    });
  }
  if (page === "seating") {
    const container = document.getElementById("seat-options");
    const output = document.getElementById("seat-result");
    const guests = document.getElementById("seat-guests");
    guests.max = Reservation.maxGuests();
    function refreshSeats() {
      for (const button of container.querySelectorAll("button")) {
        button.disabled = !guests.validity.valid || Number(guests.value) > Number(button.dataset.capacity);
        button.setAttribute("aria-pressed", "false");
      }
      output.textContent = guests.validity.valid ? "Хүрэлцэх ширээг сонгоно уу." : "1–" + guests.max + " хүн оруулна уу.";
    }
    guests.addEventListener("input", refreshSeats);
    rooms.forEach(function (area) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "project-pick";
      button.dataset.capacity = area.capacity;
      button.dataset.roomId = area.id;
      button.setAttribute("aria-pressed", "false");
      button.textContent = area.name + " · " + area.capacity + " хүн · " + area.tableType + " — " + area.purpose;
      button.addEventListener("click", function () {
        container.querySelectorAll("button").forEach(function (other) {
          other.setAttribute("aria-pressed", "false");
        });
        button.setAttribute("aria-pressed", "true");
        output.textContent = "Сонгосон хэсэг: " + area.name + ". Бодит сул суудлын баталгаа биш.";
        const link = document.createElement("a");
        link.href = "index.html?" + new URLSearchParams({room: area.id, guests: guests.value}) + "#book";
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
      const rows = faqs.filter(function (item) {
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
      const money = value => value.toLocaleString("en-US") + "₮";
      if (Array.isArray(item.foods) && item.foods.length) {
        const lines = document.createElement("ul");
        for (const food of item.foods) {
          const price = food?.unitPrice ?? food?.price;
          if (!food || typeof food.name !== "string" || !Number.isFinite(price) || !Number.isSafeInteger(food.quantity)) continue;
          const row = document.createElement("li");
          row.textContent = food.name + " · " + food.quantity + " × " + money(price) + " = " + money(food.quantity * price);
          lines.append(row);
        }
        result.append(lines);
      }
      for (const [label, value] of [["Хоолны дүн", item.subtotal], ["Хүргэлт", item.deliveryFee],
                                    ["Хөнгөлөлт" + (item.coupon ? " (" + item.coupon + ")" : ""), item.discount], ["Нийт", item.total]]) {
        if (Number.isFinite(value)) {
          const line = document.createElement("p");
          line.textContent = label + " · " + money(value);
          result.append(line);
        }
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

      // Анхны захиалгаа цуцалсан ч FIRST5 дахин хүчинтэй болохгүй.
      if (!localStorage.getItem("restaurant_first_order") && records[0]?.id) {
        localStorage.setItem("restaurant_first_order", records[0].id);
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
