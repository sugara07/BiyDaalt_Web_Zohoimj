"use strict";
// Гишүүн 6: Монгол хоолны өв, жорын тооцоо, хайлт.
// Видео болон source-ийн алдаа тусдаа үйл явдлаар ирдэг.
document.querySelectorAll("video").forEach(video => {
  const note = document.createElement("p");
  note.setAttribute("role", "status");
  function failed() {
    if (note.isConnected) return;
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "Дахин ачаалах";
    retry.addEventListener("click", () => {
      note.replaceChildren();
      note.remove();
      video.load();
    });
    note.append("Бичлэг ачаалагдсангүй. ", retry);
    video.after(note);
  }
  video.addEventListener("error", failed);
  video.querySelector("source")?.addEventListener("error", failed);
  video.addEventListener("loadedmetadata", () => note.remove());
});
document.addEventListener("DOMContentLoaded", async function () {
  const page = document.body.dataset.page;
  const status = document.getElementById("data-status");
  status.dataset.state = "loading";
  let data;
  try {
    const response = await fetch("data/culture.json", { signal: AbortSignal.timeout(10000) });
    if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
      throw new Error("JSON хариу шаардлагатай.");
    }
    data = await response.json();
    const hasText = value => typeof value === "string" && value.trim().length > 0;
    const validRows = (rows, fields) => Array.isArray(rows) &&
      rows.every(row => row && fields.every(field => hasText(row[field])));
    const validRecipes = rows => validRows(rows, ["id", "name"]) &&
      new Set(rows.map(recipe => recipe.id)).size === rows.length &&
      rows.every(recipe => Number.isInteger(recipe.base) && recipe.base > 0 &&
        Array.isArray(recipe.steps) && recipe.steps.length > 0 && recipe.steps.every(hasText) &&
        validRows(recipe.ingredients, ["name", "unit"]) && recipe.ingredients.length > 0 &&
        recipe.ingredients.every(item => Number.isFinite(item.amount) && item.amount > 0));
    const validHeritage = () => validRows(data.heritage, ["name", "topic", "text"]);
    const sections = {
      index: ["heritage", () => validHeritage() && hasText(data.fact)],
      recipes: ["recipes", () => validRecipes(data.recipes)],
      stories: ["stories", () => validRows(data.stories, ["title", "food", "text"])],
      sourcing: ["sources", () => validRows(data.sources, ["name", "stage", "desc"]) && validHeritage()],
      etiquette: ["etiquette", () => validRows(data.etiquette, ["category", "title", "text"]) && validRecipes(data.recipes)]
    };
    const [key, valid] = sections[page];
    if (!valid()) throw new Error("Соёлын өгөгдөл буруу байна.");
    const hasContent = data[key].length > 0;
    status.dataset.state = hasContent ? "success" : "empty";
    status.textContent = hasContent ? "Соёлын мэдээлэл ачааллаа." : "Өгөгдөл хоосон байна.";
    if (!hasContent) return;
  } catch (error) {
    status.dataset.state = "error";
    status.textContent = error.name === "TimeoutError" ? "Мэдээлэл хүлээх хугацаа дууслаа." : "JSON татаж чадсангүй.";
    const retry = document.createElement("button");
    retry.type = "button"; retry.textContent = "Дахин ачаалах";
    retry.addEventListener("click", () => location.reload());
    status.append(" ", retry);
    return;
  }
  function textNode(tag, value) {
    const node = document.createElement(tag);
    node.textContent = String(value);
    return node;
  }
  if (page === "index") {
    const search = document.getElementById("culture-query");
    const list = document.getElementById("heritage-list");
    function drawHeritage() {
      list.replaceChildren();
      for (const item of data.heritage || []) {
        if (!(item.topic + " " + item.name + " " + item.text).toLowerCase().includes(search.value.trim().toLowerCase())) continue;
        const card = textNode("article", "");
        card.append(textNode("small", item.topic), textNode("h3", item.name), textNode("p", item.text));
        list.append(card);
      }
      if (!list.children.length) list.textContent = "Тохирох мэдээлэл олдсонгүй.";
    }
    search.addEventListener("input", drawHeritage);
    drawHeritage();
    document.getElementById("culture-fact").textContent = data.fact || "Одоогоор танилцуулга алга.";
  }
  if (page === "recipes") {
    const search = document.getElementById("recipe-search");
    const cards = [...document.querySelectorAll(".food-container .food-card")];
    function filterRecipes() {
      const category = document.querySelector("[name=recipe-filter]:checked").id.split("-")[0];
      let matches = 0;
      for (const card of cards) {
        const included = (category === "all" || card.classList.contains("cat-" + category)) &&
          card.querySelector("h3").textContent.toLowerCase().includes(search.value.trim().toLowerCase());
        card.hidden = !included;
        if (included) matches++;
      }
      document.getElementById("recipe-matches").textContent = matches ? matches + " жор" : "Тохирох жор олдсонгүй.";
    }
    search.addEventListener("input", filterRecipes);
    document.querySelectorAll("[name=recipe-filter]").forEach(radio => radio.addEventListener("change", filterRecipes));
    filterRecipes();
    const select = document.getElementById("recipe-kind");
    const form = document.getElementById("recipe-form");
    const result = document.getElementById("recipe-result");
    data.recipes.forEach(function (recipe) {
      const option = document.createElement("option");
      option.value = recipe.id;
      option.textContent = recipe.name;
      select.appendChild(option);
    });
    const people = document.getElementById("recipe-people");
    const quantity = new Intl.NumberFormat("mn-MN", { maximumSignificantDigits: 10, useGrouping: false });
    function updateIngredients() {
      const recipe = data.recipes.find(row => row.id === select.value);
      const count = people.valueAsNumber;
      if (!recipe || !Number.isInteger(count) || !people.validity.valid) {
        people.setAttribute("aria-invalid", "true");
        result.textContent = "Хүний тоог 1–30 хүртэл бүхэл тоогоор оруулна уу.";
        return;
      }
      people.removeAttribute("aria-invalid");
      const list = document.createElement("ul");
      for (const item of recipe.ingredients) {
        const amount = quantity.format(item.amount * count / recipe.base);
        list.append(textNode("li", item.name + ": " + amount + " " + item.unit));
      }
      const steps = document.createElement("ol");
      for (const step of recipe.steps) steps.append(textNode("li", step));
      result.replaceChildren(textNode("h3", recipe.name + " — " + count + " хүн"), list,
        textNode("h4", "Хийх дараалал"), steps);
    }
    people.addEventListener("input", updateIngredients);
    select.addEventListener("change", updateIngredients);
    form.addEventListener("submit", event => {
      event.preventDefault();
      updateIngredients();
    });
    updateIngredients();
    form.querySelector('button[type="submit"]').disabled = false;
  }
  if (page === "sourcing") {
    const input = document.getElementById("term-query");
    const list = document.getElementById("term-list");
    function drawTerms() {
      list.replaceChildren();
      for (const term of data.heritage || []) {
        if (!(term.name + " " + term.text).toLowerCase().includes(input.value.trim().toLowerCase())) continue;
        const definition = document.createElement("details");
        definition.append(textNode("summary", term.name), textNode("p", term.text));
        list.append(definition);
      }
      if (!list.children.length) list.textContent = "Тохирох нэр томьёо олдсонгүй.";
    }
    input.addEventListener("input", drawTerms);
    drawTerms();
    const root = document.getElementById("sourcing-list");
    data.sources.forEach(function (item) {
      const article = document.createElement("article");
      article.className = "project-tile";
      article.append(textNode("h3", item.name), textNode("strong", item.stage), textNode("p", item.desc));
      root.appendChild(article);
    });
  }
  if (page === "etiquette") {
    const steps = data.recipes.find(recipe => recipe.id === "buuz")?.steps || [];
    const outputStep = document.getElementById("cook-step");
    const prev = document.getElementById("prev-step");
    const next = document.getElementById("next-step");
    const first = document.getElementById("first-step");
    let step = 0;
    function showStep() {
      outputStep.textContent = steps.length ? (step + 1) + " / " + steps.length + " · " + steps[step] : "Алхам байхгүй.";
      prev.disabled = first.disabled = step === 0;
      next.disabled = step >= steps.length - 1;
    }
    prev.addEventListener("click", () => { step--; showStep(); });
    next.addEventListener("click", () => { step++; showStep(); });
    first.addEventListener("click", () => { step = 0; showStep(); });
    showStep();
    const tabs = document.getElementById("etiquette-tabs");
    const output = document.getElementById("etiquette-output");
    const categories = [...new Set((data.etiquette || []).map(function (row) { return row.category; }))];
    function draw(category) {
      output.replaceChildren();
      const rows = data.etiquette.filter(function (row) { return row.category === category; });
      rows.forEach(function (row) {
        output.append(textNode("h3", row.title), textNode("p", row.text));
      });
      tabs.querySelectorAll("button").forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.textContent === category));
      });
    }
    categories.forEach(function (category) {
      const button = textNode("button", category);
      button.type = "button";
      button.className = "project-action";
      button.addEventListener("click", function () { draw(category); });
      tabs.appendChild(button);
    });
    draw(categories[0]);
  }
  if (page === "stories") {
    const input = document.getElementById("story-query");
    const target = document.getElementById("stories-list");
    function showStories() {
      target.replaceChildren();
      const query = input.value.trim().toLowerCase();
      const rows = data.stories.filter(function (item) {
        return (item.title + " " + item.food + " " + item.text).toLowerCase().includes(query);
      });
      if (!rows.length) { target.appendChild(textNode("p", "Тохирох тайлбар олдсонгүй.")); return; }
      rows.forEach(function (item) {
        const article = document.createElement("article");
        article.append(textNode("h3", item.title), textNode("p", item.text));
        target.appendChild(article);
      });
    }
    input.addEventListener("input", showStories);
    showStories();
  }
});
