"use strict";
// Гишүүн 2: үйлчилгээний мэдээллийг JSON-оос татаж шүүх.
document.addEventListener("DOMContentLoaded", async function () {
  const status = document.getElementById("service-load-status");
  const select = document.getElementById("service-filter");
  const target = document.getElementById("service-live");
  let services;
  status.dataset.state = "loading";
  status.textContent = "Үйлчилгээний мэдээлэл ачаалж байна…";
  try {
    const response = await fetch("../data/service-guide.json", {signal: AbortSignal.timeout(10000)});
    if (!response.ok || !/^application\/json(?:\s*;|$)/i.test(response.headers.get("Content-Type") || "")) throw new Error("HTTP " + response.status);
    services = await response.json();
    if (!Array.isArray(services)) throw new Error("Өгөгдөл буруу");
    if (services.some(item => !item || typeof item.id !== "string" || typeof item.name !== "string" || typeof item.answer !== "string" ||
        !["delivery.html", "catering.html", "offers.html", "feedback.html"].includes(item.url))) {
      throw new Error("Үйлчилгээний өгөгдөл буруу");
    }
  } catch (error) {
    status.dataset.state = "error";
    status.textContent = "Алдаа: мэдээлэл татаж чадсангүй";
    const retry = document.createElement("button");
    retry.type = "button"; retry.textContent = "Дахин ачаалах";
    retry.addEventListener("click", () => location.reload());
    status.append(" ", retry);
    return;
  }
  function display() {
    target.replaceChildren();
    const rows = services.filter(function (item) {
      return !select || select.value === "all" || select.value === item.id;
    });
    status.dataset.state = rows.length ? "success" : "empty";
    status.textContent = rows.length ? rows.length + " үйлчилгээ харуулж байна." : "Өгөгдөл хоосон байна.";
    rows.forEach(function (item) {
      const article = document.createElement("article");
      const heading = document.createElement("h3");
      const description = document.createElement("p");
      const link = document.createElement("a");
      heading.textContent = item.name;
      description.textContent = item.answer;
      link.href = item.url;
      link.textContent = "Дэлгэрэнгүй";
      article.append(heading, description, link);
      target.append(article);
    });
  }
  select?.addEventListener("change", display);
  display();
});
