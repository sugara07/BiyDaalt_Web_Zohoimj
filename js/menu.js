"use strict";
// Гишүүн 4: JSON файлтай хоолны цэс; UI framework байхгүй.
document.addEventListener("DOMContentLoaded", async function () {
  const page = document.body.dataset.page;
  const status = document.getElementById("data-status");
  status.dataset.state = "loading";
  let data;
  try {
    const response = await fetch("../data/menu.json");
    if (!response.ok) throw new Error("HTTP " + response.status);
    data = await response.json();
    if (!Array.isArray(data.items) || !Array.isArray(data.seasonal)) throw new Error("Формат буруу");
    if (page !== "seasonal" && data.items.some(item => !item || typeof item.id !== "string" || typeof item.name !== "string" ||
        !Number.isFinite(item.price) || item.price < 0 || typeof item.ingredients !== "string")) {
      throw new Error("Хоолны мэдээлэл буруу");
    }
    const rows = page === "seasonal" ? data.seasonal : data.items;
    status.dataset.state = rows.length ? "success" : "empty";
    status.textContent = rows.length ? "Цэсийн мэдээлэл ачааллаа." : "Харуулах мэдээлэл алга.";
  } catch (error) {
    status.dataset.state = "error";
    status.textContent = "Цэс ачаалж чадсангүй";
    const retry = document.createElement("button");
    retry.type = "button"; retry.textContent = "Дахин ачаалах";
    retry.addEventListener("click", () => location.reload());
    status.append(" ", retry);
    return;
  }
  const money = function (n) { return Number(n).toLocaleString("en-US") + "₮"; };
  const text = function (tag, value) {
    const node = document.createElement(tag);
    node.textContent = String(value);
    return node;
  };
  const labels = {main: "Үндсэн хоол", side: "Хачир", drink: "Ундаа"};
  function addRow(root, values) {
    const tr = document.createElement("tr");
    values.forEach(function (value, index) {
      const cell = text(index === 0 ? "th" : "td", value);
      if (index === 0) cell.scope = "row";
      tr.appendChild(cell);
    });
    root.appendChild(tr);
  }
  function loadFavorites() {
    try {
      const ids = JSON.parse(localStorage.getItem("khukh_menu_favorites") || "[]");
      return Array.isArray(ids) ? ids.filter(function (id) { return typeof id === "string"; }) : [];
    } catch (error) { return []; }
  }
  if (page === "index") {
    const queryInput = document.getElementById("menu-query");
    const select = document.getElementById("menu-filter");
    const target = document.getElementById("menu-items");
    function drawMenu() {
      target.replaceChildren();
      const query = queryInput.value.trim().toLowerCase();
      const rows = data.items.filter(function (food) {
        return (select.value === "all" || food.type === select.value) &&
          food.name.toLowerCase().includes(query);
      });
      if (!rows.length) { target.appendChild(text("p", "Тохирох хоол олдсонгүй.")); return; }
      rows.forEach(function (food) {
        const card = document.createElement("article");
        card.className = "project-tile";
        if (food.image) {
          const img = document.createElement("img");
          img.src = food.image;
          img.alt = food.name + "-ны жишиг зураг";
          img.loading = "lazy";
          card.appendChild(img);
        }
        card.append(text("h3", food.name), text("p", food.serving),
          text("strong", money(food.price)), text("p", food.ingredients));
        const link = text("a", food.name + " · Дэлгэрэнгүй");
        link.href = "dish.html?id=" + encodeURIComponent(food.id);
        card.append(text("small", labels[food.type]), document.createElement("br"), link);
        target.appendChild(card);
      });
    }
    queryInput.addEventListener("input", drawMenu);
    select.addEventListener("change", drawMenu);
    document.getElementById("clear-menu").addEventListener("click", () => {
      queryInput.value = ""; select.value = "all"; drawMenu(); queryInput.focus();
    });
    drawMenu();
  }
  if (page === "compare") {
    const a = document.getElementById("food-a");
    const b = document.getElementById("food-b");
    data.items.forEach(function (food) {
      for (const select of [a, b]) {
        const option = document.createElement("option");
        option.value = food.id;
        option.textContent = food.name;
        select.appendChild(option);
      }
    });
    if (data.items.length > 1) b.selectedIndex = 1;
    function drawComparison() {
      const root = document.getElementById("compare-body");
      root.replaceChildren();
      const one = data.items.find(function (f) { return f.id === a.value; });
      const two = data.items.find(function (f) { return f.id === b.value; });
      if (!one || !two) {
        addRow(root, ["Төлөв", "Харьцуулах хоол алга."]);
        return;
      }
      if (one.id === two.id) {
        addRow(root, ["Ижил хоол сонгосон", "Өөр хоёр хоол сонгоно уу."]);
        return;
      }
      addRow(root, ["Ангилал", labels[one.type] + " / " + labels[two.type]]);
      addRow(root, ["Хоол", one.name + " / " + two.name]);
      addRow(root, ["Үнэ", money(one.price) + " / " + money(two.price)]);
      addRow(root, ["Порц", one.serving + " / " + two.serving]);
      addRow(root, ["Орц", one.ingredients + " / " + two.ingredients]);
      addRow(root, ["Анхаарах орц", one.allergens + " / " + two.allergens]);
    }
    document.getElementById("compare-food").addEventListener("click", drawComparison);
    for (const field of [a, b]) field.addEventListener("change", drawComparison);
    document.getElementById("reset-compare").addEventListener("click", () => {
      a.selectedIndex = 0; b.selectedIndex = Math.min(1, b.options.length - 1); drawComparison();
    });
    drawComparison();
  }
  if (page === "ingredients") {
    const root = document.getElementById("ingredients-body");
    const input = document.getElementById("ingredient-query");
    function filterIngredients() {
      root.replaceChildren();
      const query = input.value.trim().toLowerCase();
      for (const food of data.items) {
        if ((food.name + " " + food.ingredients + " " + food.allergens).toLowerCase().includes(query)) {
          addRow(root, [food.name, food.ingredients, food.allergens]);
        }
      }
      if (!root.children.length) addRow(root, ["Тохирох орц олдсонгүй."]);
    }
    input.addEventListener("input", filterIngredients);
    filterIngredients();
  }
  if (page === "favorites") {
    const id = new URLSearchParams(location.search).get("id") ?? "buuz";
    const dish = data.items.find(item => item.id === id);
    const info = document.querySelector(".dish-info");
    const figure = document.querySelector(".dish-photo");
    if (!dish) {
      document.getElementById("page-title").textContent = "Хоол олдсонгүй";
      info.replaceChildren(text("p", "Ийм дугаартай хоол байхгүй байна."));
      figure.hidden = true;
    } else {
      if (id !== "buuz") {
        document.getElementById("page-title").textContent = dish.name + " — дэлгэрэнгүй";
        document.title = dish.name + " | Хөх тэнгэр";
        figure.querySelector("img").src = dish.image;
        figure.querySelector("img").alt = dish.name;
        figure.querySelector("figcaption").textContent = dish.name + " · Жишиг дүрслэл";
        const title = text("h2", dish.name);
        title.id = "dish-title";
        info.replaceChildren(title, text("strong", money(dish.price) + " / " + dish.serving),
          text("p", labels[dish.type]), text("h3", "Найрлага"), text("p", dish.ingredients),
          text("p", "Анхаарах орц · " + dish.allergens));
      }
      const order = text("a", "Ширээ, хоол захиалах");
      order.className = "btn";
      order.href = "../booking/index.html?food=" + encodeURIComponent(dish.id) + "#book";
      info.append(order);
    }
    const back = text("a", "Цэс рүү буцах"); back.href = "index.html"; info.append(" ", back);

    const choices = document.getElementById("favorites-choices");
    const list = document.getElementById("favorites-list");
    let favorites = loadFavorites();
    function drawList() {
      list.replaceChildren();
      data.items.forEach(function (food) {
        if (favorites.includes(food.id)) list.appendChild(text("li", food.name + " · " + money(food.price)));
      });
      if (!list.children.length) list.appendChild(text("li", "Дуртай хоол сонгоогүй байна."));
    }

    function showChoice(button, food) {
      const selected = favorites.includes(food.id);
      button.setAttribute("aria-pressed", String(selected));
      button.textContent = (selected ? "♥ " : "♡ ") + food.name + " — " + money(food.price);
    }

    data.items.forEach(function (food) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "project-favorite";
      button.setAttribute("aria-label", food.name);
      showChoice(button, food);
      button.addEventListener("click", function () {
        const next = favorites.includes(food.id)
          ? favorites.filter(function (id) { return id !== food.id; })
          : [...favorites, food.id];
        try {
          localStorage.setItem("khukh_menu_favorites", JSON.stringify(next));
          favorites = next;
          showChoice(button, food);
          drawList();
          status.dataset.state = "success";
          status.textContent = "Дуртай хоолны жагсаалт шинэчлэгдлээ.";
        } catch (error) {
          status.dataset.state = "error";
          status.textContent = "Браузер сонголтыг хадгалж чадсангүй.";
        }
      });
      choices.appendChild(button);
    });
    drawList();
  }
  if (page === "seasonal") {
    const form = document.getElementById("set-form");
    const fields = form.elements;
    const sets = [...document.querySelectorAll(".set-card")].map(card => ({
      name: card.querySelector("h3").textContent,
      capacity: Number(card.dataset.capacity),
      price: Number(card.querySelector(".set-total b").textContent.replace(/[^0-9]/g, ""))
    }));
    sets.forEach((item, index) => fields.set.add(new Option(item.name, index)));
    function updateSet() {
      const set = sets[fields.set.selectedIndex];
      const count = Math.ceil(Number(fields.guests.value) * Number(fields.servings.value) / set.capacity);
      document.getElementById("set-result").textContent = form.checkValidity()
        ? count + " багц × " + money(set.price) + " = " + money(count * set.price)
        : "1–80 хүн, нэг хүнд 1–5 порц оруулна уу.";
    }
    document.getElementById("set-minus").addEventListener("click", () => { fields.servings.stepDown(); updateSet(); });
    document.getElementById("set-plus").addEventListener("click", () => { fields.servings.stepUp(); updateSet(); });
    form.addEventListener("submit", event => event.preventDefault());
    form.addEventListener("input", updateSet);
    form.addEventListener("reset", () => setTimeout(updateSet));
    updateSet();
    const target = document.getElementById("seasonal-items");
    data.seasonal.forEach(function (row) {
      const article = document.createElement("article");
      article.className = "project-tile";
      article.append(text("h3", row.season + " · " + row.title), text("p", row.text));
      target.append(article);
    });
  }
});
