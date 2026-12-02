"use strict";

// Нүүр, захиалга, төлөвлөгч гурвуулаа нэг хуваарь, нэг танхимын жагсаалт уншина.
window.Reservation = (() => {
  const source = new URL("../data/visit.json", document.currentScript.src);
  const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  const weekdays = ["Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба", "Ням"];
  const localClock = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ulaanbaatar", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  });
  let request;
  let schedule;

  async function readJSON(url) {
    const response = await fetch(url, {signal: AbortSignal.timeout(10000)});
    if (!response.ok || !/^application\/json(?:\s*;|$)/i.test(response.headers.get("Content-Type") || "")) {
      throw new Error("JSON хариу ирсэнгүй.");
    }
    return response.json();
  }

  function load() {
    if (!request) {
      request = readJSON(source).then(data => {
        if (!data?.info || !Array.isArray(data.hours) || !Array.isArray(data.spaces)) {
          throw new Error("Хуваарь, танхимын бүтэц буруу.");
        }
        const roomIds = new Set();
        for (const room of data.spaces) {
          if (!room || typeof room.id !== "string" || !/^[a-z][a-z0-9-]*$/.test(room.id) || roomIds.has(room.id) ||
              !Number.isSafeInteger(room.capacity) || room.capacity < 1 || room.capacity > 100 ||
              ![room.name, room.tableType, room.purpose].every(value => typeof value === "string" && value.trim())) {
            throw new Error("Танхимын өгөгдөл буруу.");
          }
          roomIds.add(room.id);
        }
        if (data.hours.length && (data.hours.length !== 7 || data.hours.some((row, index) =>
          !row || row.day !== weekdays[index] || (row.closed !== undefined && typeof row.closed !== "boolean") ||
          (!row.closed && (!clock.test(row.open) || !clock.test(row.close) || row.close <= row.open))))) {
          throw new Error("Долоо хоногийн хуваарь бүрэн бус.");
        }
        schedule = data;
        return data;
      });
    }
    return request;
  }

  function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T12:00:00Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function visitTimeError(day, time) {
    if (schedule?.hours.length !== 7) return "Ажиллах цаг ачаалагдаагүй байна.";
    if (!validDate(day) || !clock.test(time)) return "Огноо болон цагаа зөв оруулна уу.";
    if (day + " " + time <= localClock.format(new Date())) return "Улаанбаатарын цагаар ирээдүйн огноо, цаг сонгоно уу.";
    const weekday = new Date(day + "T12:00:00Z").getUTCDay();
    const hours = schedule.hours[(weekday + 6) % 7];
    if (hours.closed) return "Энэ өдөр хаалттай. Өөр өдөр сонгоно уу.";
    if (time < hours.open || time >= hours.close) return "Ажиллах хуваарь " + hours.open + "–" + hours.close + ". Энэ хооронд цаг сонгоно уу.";
    return "";
  }

  function maxGuests() {
    return Math.max(0, ...(schedule?.spaces || []).map(room => room.capacity));
  }

  function fits(room, value) {
    const guests = Number(value);
    return Number.isSafeInteger(guests) && guests >= 1 && guests <= room.capacity;
  }

  function roomOptions(select, guests, auto) {
    const previous = select.value;
    select.replaceChildren(new Option(auto ? "Багтаамжаар санал болгох" : "Танхимаа сонгоно уу", ""));
    let firstFit = "";
    for (const room of schedule.spaces) {
      const option = new Option(room.name + " · " + room.tableType + " · " + room.capacity + " хүн", room.id);
      option.disabled = !fits(room, guests);
      if (!option.disabled && !firstFit) firstFit = room.id;
      select.add(option);
    }
    const matches = schedule.spaces.some(room => room.id === previous && fits(room, guests));
    select.value = matches ? previous : (auto ? "" : firstFit);
  }

  function checkForm(form) {
    const fields = form.elements;
    const error = visitTimeError(fields.date.value, fields.time.value);
    if (error) return {error};
    if (!Number.isInteger(Number(fields.guests.value)) || Number(fields.guests.value) < 1 ||
        Number(fields.guests.value) > maxGuests()) return {error: "Зочдын тоог 1–" + maxGuests() + " хооронд оруулна уу."};
    const room = schedule.spaces.find(item => item.id === fields.area.value && fits(item, fields.guests.value));
    return room ? {room} : {error: "Зочдын тоонд хүрэлцэх танхим сонгоно уу."};
  }

  function showError(status) {
    status.dataset.state = "error";
    status.replaceChildren("Мэдээлэл ачаалж чадсангүй. ");
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "Дахин ачаалах";
    retry.addEventListener("click", () => { retry.disabled = true; location.reload(); }, {once: true});
    status.append(retry);
  }

  // Алдаатай холбоосын оролтыг цэвэрлэнэ. Хэрэглэгч тухайн талбарыг дахин бөглөнө.
  async function setupBookingForm(form) {
    const status = form.querySelector("#reservation-status");
    const fields = form.elements;
    try { await load(); } catch { showError(status); return false; }
    if (!schedule.spaces.length || !schedule.hours.length) {
      status.dataset.state = "empty";
      status.textContent = "Ажиллах цаг эсвэл танхимын мэдээлэл хоосон байна. Захиалга түр боломжгүй.";
      return false;
    }
    const today = localClock.format(new Date()).slice(0, 10);
    fields.date.min = today;
    const limit = maxGuests();
    if (fields.guests.tagName === "SELECT") {
      for (let i = 1; i <= limit; i++) fields.guests.add(new Option(i + " хүн", String(i)));
    } else fields.guests.max = limit;
    const query = new URLSearchParams(location.search);
    const invalid = new Map();
    function issue(field, name) {
      fields[field].value = "";
      invalid.set(field, name);
    }
    if (query.has("date")) {
      const day = query.get("date");
      if (query.getAll("date").length === 1 && validDate(day) && day >= today) fields.date.value = day;
      else issue("date", "огноо");
    }
    if (query.has("time")) {
      const time = query.get("time");
      if (query.getAll("time").length === 1 && clock.test(time)) fields.time.value = time;
      else issue("time", "цаг");
    }
    if (fields.date.value && fields.time.value && visitTimeError(fields.date.value, fields.time.value)) issue("time", "цаг");
    if (query.has("guests")) {
      const count = query.get("guests");
      if (query.getAll("guests").length === 1 && /^[1-9]\d*$/.test(count) && Number(count) <= limit) fields.guests.value = count;
      else issue("guests", "хүний тоо");
    }
    roomOptions(fields.area, fields.guests.value, false);
    if (query.has("room") || query.has("area")) {
      const old = !query.has("room");
      const value = query.get(old ? "area" : "room");
      const room = schedule.spaces.find(item => item.id === value || (old && (item.name === value || item.tableType === value)));
      if (room && fits(room, fields.guests.value) && query.getAll("room").length + query.getAll("area").length === 1) fields.area.value = room.id;
      else issue("area", "танхим");
    }
    function showStatus() {
      status.dataset.state = invalid.size ? "invalid" : "success";
      status.textContent = invalid.size ? "Холбоосын мэдээлэл буруу байна. Дахин сонгоно уу — " + [...invalid.values()].join(", ") + "." :
        "Улаанбаатарын цаг. Танхимын багтаамж нь жишиг бөгөөд бодит сул суудлыг харуулахгүй.";
    }
    function refresh(event) {
      const field = event.target;
      if (field.name === "guests") {
        roomOptions(fields.area, fields.guests.value, false);
        if (invalid.has("area")) fields.area.value = "";
      }
      if (invalid.has(field.name) && field.value && field.validity.valid) invalid.delete(field.name);
      showStatus();
    }
    form.addEventListener("input", refresh);
    form.addEventListener("reset", () => setTimeout(() => {
      invalid.clear();
      roomOptions(fields.area, fields.guests.value, false);
      showStatus();
    }, 0));
    showStatus();
    return true;
  }

  return {load, readJSON, showError, visitTimeError, roomOptions, fits, maxGuests, checkForm, setupBookingForm,
    today: () => localClock.format(new Date()).slice(0, 10)};
})();
