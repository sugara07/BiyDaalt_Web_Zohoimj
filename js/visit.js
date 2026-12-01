"use strict";
// Гишүүн 5: зочлох мэдээлэл; бүх газар, цаг нь жишиг.
document.addEventListener("DOMContentLoaded", async function () {
  const page = document.body.dataset.page;
  const status = document.getElementById("data-status");
  status.dataset.state = "loading";
  let info;
  try {
    info = await Reservation.load();
    if (page === "access" && (!Array.isArray(info.accessQuestions) || info.accessQuestions.some(text => typeof text !== "string"))) {
      throw new Error("Хүртээмжийн асуултууд буруу.");
    }
    const rows = page === "hours" ? info.hours : page === "access" ? info.accessQuestions : info.spaces;
    let hasContent = Boolean(rows?.length);
    if (page === "index") hasContent = Boolean(info.info.address);
    if (page === "planner") hasContent = Boolean(info.hours.length && info.spaces.length);
    status.dataset.state = hasContent ? "success" : "empty";
    status.textContent = hasContent ? "Зочлох мэдээлэл ачааллаа." : "Мэдээлэл хоосон байна.";
    if (!hasContent) return;
  } catch {
    Reservation.showError(status);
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
    if (info.info.arrival) target.append(element("p", info.info.arrival));
  }
  if (page === "hours") {
    const target = document.getElementById("hours-body");
    const index = (new Date(Reservation.today() + "T12:00:00Z").getUTCDay() + 6) % 7;
    info.hours.forEach(function (item, number) {
      const row = document.createElement("tr");
      if (number === index) row.setAttribute("aria-current", "date");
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
      const fits = info.spaces.filter(space => Reservation.fits(space, count.value));
      notice.textContent = fits.length ? fits.length + " танхим хүрэлцэнэ." : "Хүрэлцэх танхим олдсонгүй.";
      const rooms = onlyFit.checked ? fits : info.spaces;
      rooms.forEach(function (space) {
        const article = document.createElement("article");
        article.className = "project-tile";
        article.append(element("h3", space.name), element("p", space.tableType), element("p", "Жишиг багтаамж: " + space.capacity + " хүн"), element("p", space.purpose));
        article.append(element("strong", fits.includes(space) ? "Хүрэлцэнэ" : "Багтаамж хүрэхгүй"));
        if (fits.includes(space)) {
          const link = element("a", "Энэ танхимыг сонгох");
          link.href = "../booking/index.html?" + new URLSearchParams({room: space.id, guests: count.value}) + "#book";
          article.append(" ", link);
        }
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
    const fields = form.elements;
    const result = document.getElementById("visit-plan-result");
    fields.date.min = Reservation.today();
    fields.guests.max = Reservation.maxGuests();
    function refresh() {
      Reservation.roomOptions(fields.space, fields.guests.value, true);
      result.textContent = "Мэдээллээ оруулаад төлөвлөгөө гаргана уу.";
    }
    refresh();
    form.addEventListener("input", event => {
      if (event.target === fields.guests) refresh();
      else result.textContent = "Сонголт өөрчлөгдлөө. Төлөвлөгөөг дахин гаргана уу.";
    });
    form.addEventListener("reset", () => setTimeout(refresh, 0));
    form.addEventListener("submit", event => {
      event.preventDefault();
      result.replaceChildren();
      if (!form.reportValidity()) return;
      const date = fields.date.value;
      const time = fields.time.value;
      const guests = fields.guests.value;
      const error = Reservation.visitTimeError(date, time);
      if (error) { result.textContent = error; return; }
      const room = info.spaces.filter(room => Reservation.fits(room, guests) && (!fields.space.value || fields.space.value === room.id))
        .sort((a, b) => a.capacity - b.capacity)[0];
      if (!room) {
        result.textContent = "Тохирох багтаамж алга. ";
        const group = element("a", "Бүлгийн захиалга");
        group.href = "../booking/group.html";
        result.append(group);
        return;
      }
      result.textContent = date + " · " + time + " · " + guests + " зочин · " + document.getElementById("plan-reason").value +
        ". Санал болгох танхим — " + room.name + " (" + room.tableType + "). ";
      const link = element("a", "Ширээ захиалах");
      link.href = "../booking/index.html?" + new URLSearchParams({date, time, guests, room: room.id}) + "#book";
      result.append(link);
    });
    form.querySelector('button[type="submit"]').disabled = false;
  }
});
