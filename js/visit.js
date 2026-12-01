"use strict";
// Гишүүн 5: зочлох мэдээлэл; бүх газар, цаг нь жишиг.
document.addEventListener("DOMContentLoaded", async function () {
  const page = document.body.dataset.page;
  const status = document.getElementById("data-status");
  status.dataset.state = "loading";
  let info;
  try {
    const response = await fetch("../data/visit.json");
    if (!response.ok) throw new Error("HTTP " + response.status);
    info = await response.json();
    if (!info.info || !Array.isArray(info.hours) || !Array.isArray(info.spaces)) {
      throw new Error("Өгөгдөл бүрэн бус");
    }
    if (info.spaces.some(room => !room || typeof room.name !== "string" || !Number.isInteger(room.capacity) || room.capacity < 1) ||
        info.hours.some(row => !row || typeof row.day !== "string" || (!row.closed && (!row.open || !row.close)))) {
      throw new Error("Зочлох мэдээлэл буруу");
    }
    const rows = page === "hours" ? info.hours : page === "access" ? info.accessQuestions : info.spaces;
    const hasContent = page === "index" ? Boolean(info.info.address) : Boolean(rows?.length);
    status.dataset.state = hasContent ? "success" : "empty";
    status.textContent = hasContent ? "Зочлох мэдээлэл ачааллаа." : "Мэдээлэл хоосон байна.";
    if (!hasContent) return;
  } catch (error) {
    status.dataset.state = "error";
    status.textContent = "Мэдээлэл татахад алдаа гарлаа";
    const retry = document.createElement("button");
    retry.type = "button"; retry.textContent = "Дахин ачаалах";
    retry.addEventListener("click", () => location.reload());
    status.append(" ", retry);
    return;
  }
  function element(tag, value) {
    const node = document.createElement(tag);
    node.textContent = String(value);
    return node;
  }
  if (page === "index") {
    const target = document.getElementById("visit-overview");
    target.append(element("p", "Хаяг: " + info.info.address));
    target.append(element("p", "Утас: " + info.info.phone));
    target.append(element("p", info.info.note));
  }
  if (page === "hours") {
    const target = document.getElementById("hours-body");
    const index = (new Date().getDay() + 6) % 7;
    info.hours.forEach(function (item, number) {
      const row = document.createElement("tr");
      if (number === index) row.style.fontWeight = "bold";
      const th = element("th", item.day + (number === index ? " (өнөөдөр)" : ""));
      th.scope = "row";
      row.append(th, element("td", item.closed ? "Хаалттай" : item.open),
        element("td", item.closed ? "—" : item.close + (number > 4 ? " · Амралтын өдөр" : "")));
      target.appendChild(row);
    });
  }
  if (page === "spaces") {
    const target = document.getElementById("visit-spaces");
    const count = document.getElementById("space-count");
    const onlyFit = document.getElementById("only-fit");
    function drawSpaces() {
      target.replaceChildren();
      const notice = document.getElementById("space-note");
      if (!count.validity.valid) { notice.textContent = "1–40 хүн оруулна уу."; return; }
      const fits = info.spaces.filter(space => space.capacity >= Number(count.value));
      notice.textContent = fits.length ? fits.length + " танхим хүрэлцэнэ." : "Хүрэлцэх танхим олдсонгүй.";
      const rooms = onlyFit.checked ? fits : info.spaces;
      rooms.forEach(function (space) {
      const article = document.createElement("article");
      article.className = "project-tile";
      article.append(element("h3", space.name), element("p", "Жишиг багтаамж: " + space.capacity + " хүн"), element("p", space.purpose));
      article.append(element("strong", fits.includes(space) ? "Хүрэлцэнэ" : "Багтаамж хүрэхгүй"));
      target.appendChild(article);
      });
    }
    count.addEventListener("input", drawSpaces);
    onlyFit.addEventListener("change", drawSpaces);
    drawSpaces();
  }
  if (page === "access") {
    const target = document.getElementById("access-list");
    (info.accessQuestions || []).forEach(function (question) { target.appendChild(element("li", question)); });
    const form = document.getElementById("access-form");
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      document.getElementById("access-answer").textContent =
        "Лавлах асуулт: " + form.elements.need.value + ". Энэ мэдээлэл серверт илгээгдээгүй.";
    });
    form.querySelector('button[type="submit"]').disabled = false;
  }
  if (page === "planner") {
    const form = document.getElementById("visit-plan-form");
    const dateInput = document.getElementById("plan-date");
    const spaces = [...info.spaces].sort(function (a, b) { return a.capacity - b.capacity; });
    const today = new Date();
    const formatDate = function (d) {
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    };
    dateInput.min = formatDate(today);
    spaces.forEach(room => form.elements.space.add(new Option(room.name, room.name)));
    const result = document.getElementById("visit-plan-result");
    function clearPlan() { result.textContent = "Мэдээллээ оруулаад төлөвлөгөө гаргана уу."; }
    form.addEventListener("input", clearPlan);
    form.addEventListener("reset", clearPlan);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const date = dateInput.value;
      const guests = Number(form.elements.guests.value);
      const reason = document.getElementById("plan-reason").value;
      const time = form.elements.time.value;
      const arrival = new Date(date + "T" + time);
      const hours = info.hours[(arrival.getDay() + 6) % 7];
      if (!hours || hours.closed || time < hours.open || time >= hours.close || arrival <= new Date()) {
        result.textContent = hours && !hours.closed ? "Ирээдүйн цаг сонгоно уу. Жишиг хуваарь " + hours.open + "–" + hours.close : "Энэ өдөр хаалттай.";
        return;
      }
      if (date < formatDate(new Date()) || guests < 1 || guests > 40) {
        result.textContent = "Өдөр, зочдын тоог дахин шалгана уу.";
        return;
      }
      const requested = form.elements.space.value;
      const space = spaces.find(item => guests <= item.capacity && (!requested || item.name === requested));
      if (!space) {
        result.textContent = "Тохирох багтаамж алга. Өөр танхим сонгох эсвэл бүлгийн тооцоо нээнэ үү. ";
        const group = element("a", "Бүлгийн захиалга"); group.href = "../booking/group.html"; result.append(group);
        return;
      }
      result.textContent = date + " · " + guests + " зочин · " + reason +
        ". Санал болгох жишиг хэсэг: " + (space ? space.name : "Бүлгийн захиалгаар лавлах") +
        ". Энэ нь бодит захиалга биш.";
      const link = element("a", "Ширээ захиалах");
      link.href = "../booking/index.html?" + new URLSearchParams({date, time, guests, area: space.bookingArea}) + "#book";
      result.append(" " + time + " · ", link);
    });
    form.querySelector('button[type="submit"]').disabled = false;
  }
});
