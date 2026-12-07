"use strict";
// Гишүүн 4: JSON файлтай хоолны цэс; UI framework байхгүй.
document.addEventListener("DOMContentLoaded", async function () {
  const page = document.body.dataset.page;
  const status = document.getElementById("data-status");
  status.dataset.state = "loading";
  let data;
  try {
    data = await RestaurantCart.load();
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
  const labels = {main: "Үндсэн хоол", side: "Хачир", drink: "Ундаа", dessert: "Амттан"};
  function addToCart(id, quantity, output) {
    try {
      const previous = RestaurantCart.lines().find(row => row.id === id)?.quantity || 0;
      if (previous + quantity > RestaurantCart.limit) {
        output.textContent = "Нэг төрлөөс 20 хүртэл захиална. Сагсанд одоо " + previous + " байна.";
        return false;
      }
      RestaurantCart.change(id, quantity);
      return true;
    } catch {
      output.textContent = "Сагсыг энэ браузерт хадгалж чадсангүй.";
      return false;
    }
  }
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
      status.dataset.state = rows.length ? "success" : "empty";
      if (!rows.length) {
        status.textContent = data.items.length
          ? "Тохирох хоол олдсонгүй. Өөр нэр эсвэл төрөл сонгоно уу."
          : "Одоогоор цэсэнд хоол алга.";
        return;
      }
      status.textContent = rows.length + " хоол олдлоо.";
      rows.forEach(function (food) {
        const card = document.createElement("article");
        card.className = "project-tile menu-item";
        const details = document.createElement("a");
        details.href = "dish.html?id=" + encodeURIComponent(food.id);
        if (food.image) {
          const img = document.createElement("img");
          img.src = food.image;
          img.alt = food.imageAlt || food.name;
          img.width = 800;
          img.height = 600;
          img.loading = "lazy";
          details.append(img);
        }
        details.append(text("h2", food.name));
        const portion = text("p", food.serving);
        portion.className = "menu-portion";
        portion.append(text("strong", money(food.price)));
        const ingredients = text("p", food.ingredients);
        ingredients.className = "menu-ingredients";
        card.append(details, portion, ingredients);
        const actions = document.createElement("div");
        actions.className = "menu-card-actions";
        const more = text("a", "Дэлгэрэнгүй");
        more.href = details.href;
        more.setAttribute("aria-label", food.name + " — дэлгэрэнгүй");
        const add = text("button", "Сагсанд нэмэх");
        add.type = "button";
        add.setAttribute("aria-label", food.name + " сагсанд нэмэх");
        const feedback = text("p", "");
        feedback.className = "menu-cart-message";
        feedback.setAttribute("role", "status");
        add.addEventListener("click", () => {
          if (addToCart(food.id, 1, feedback)) feedback.textContent = food.name + " сагсанд нэмэгдлээ.";
        });
        actions.append(more, add);
        card.append(actions, feedback);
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
    const prices = [];
    for (const row of document.querySelectorAll("tr[data-food-id]")) {
      const item = data.items.find(food => food.id === row.dataset.foodId);
      if (!item) { row.hidden = true; continue; }
      const each = Math.round(item.price / Number(row.dataset.people));
      row.cells[0].textContent = item.name;
      row.cells[2].textContent = item.serving;
      row.cells[4].textContent = money(item.price);
      row.cells[5].textContent = money(each);
      prices.push({cell:row.cells[5], each});
    }
    const minimum = Math.min(...prices.map(row => row.each));
    for (const row of prices) row.cell.classList.toggle("best", row.each === minimum);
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
    const type = document.getElementById("ingredient-type");
    function filterIngredients() {
      root.replaceChildren();
      const query = input.value.trim().toLowerCase();
      for (const food of data.items) {
        const matchesType = type.value === "all" || food.type === type.value;
        if (matchesType && (food.name + " " + food.ingredients + " " + food.allergens).toLowerCase().includes(query)) {
          addRow(root, [food.name, food.ingredients, food.allergens]);
        }
      }
      if (!root.children.length) addRow(root, ["Тохирох орц олдсонгүй."]);
    }
    input.addEventListener("input", filterIngredients);
    type.addEventListener("change", filterIngredients);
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
        figure.hidden = !dish.image;
        if (dish.image) {
          figure.querySelector("img").src = dish.image;
          figure.querySelector("img").alt = dish.imageAlt || dish.name;
          figure.querySelector("figcaption").textContent = dish.imageCaption || dish.name;
        }
        const title = text("h2", dish.name);
        title.id = "dish-title";
        info.replaceChildren(title, text("strong", money(dish.price) + " / " + dish.serving),
          text("p", labels[dish.type]), text("h3", "Найрлага"), text("p", dish.ingredients),
          text("p", "Анхаарах орц · " + dish.allergens));
      }
      if (id === "buuz") {
        document.getElementById("page-title").textContent = dish.name + " — дэлгэрэнгүй";
        document.getElementById("dish-title").textContent = dish.name;
        document.title = dish.name + " | Хөх тэнгэр";
        info.querySelector(".dish-price").textContent = money(dish.price) + " / " + dish.serving;
        info.querySelector(".ing-list").replaceChildren(...dish.ingredients.split(", ").map(part => text("li", part)));
      }
      const actionStatus = text("p", "");
      actionStatus.setAttribute("role", "status");
      const order = text("a", "Сагсанд нэмээд захиалах");
      order.className = "btn";
      order.href = "../booking/index.html#book";
      let navigating = false;
      order.addEventListener("click", event => {
        if (navigating || !addToCart(dish.id, 1, actionStatus)) {
          event.preventDefault();
          return;
        }
        navigating = !event.ctrlKey && !event.metaKey && !event.shiftKey;
      });
      window.addEventListener("pageshow", () => { navigating = false; });
      info.append(order, actionStatus);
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
    const sets = data.sets;
    const order = document.getElementById("add-set");
    const output = document.getElementById("set-result");
    const grid = document.querySelector(".set-grid");
    const cards = new Map([...grid.querySelectorAll(".set-card")].map(card => [card.querySelector("h3").textContent, card]));
    grid.replaceChildren();
    for (const item of sets) {
      fields.set.add(new Option(item.name, item.id));
      const card = cards.get(item.name) || document.createElement("article");
      card.classList.add("set-card");
      card.dataset.setId = item.id;
      const list = document.createElement("ul");
      list.className = "set-items";
      let individualPrice = 0;
      for (const id of item.contents) {
        const food = data.items.find(food => food.id === id);
        individualPrice += food.price;
        const line = document.createElement("li");
        line.append(text("span", food.name), text("span", money(food.price)));
        list.append(line);
      }
      const price = document.createElement("p");
      price.className = "set-total";
      price.append(text("s", money(individualPrice)), text("b", money(item.price)));
      card.replaceChildren(text("h3", item.name), text("p", item.capacity + " хүний порц"), list, price, text("p", money(individualPrice - item.price) + " хэмнэнэ"));
      grid.append(card);
    }
    function updateSet() {
      const set = sets.find(item => item.id === fields.set.value);
      const count = set && Math.ceil(Number(fields.guests.value) * Number(fields.servings.value) / set.capacity);
      const valid = set && form.checkValidity() && Number.isSafeInteger(count) && count > 0;
      output.textContent = valid ? count + " багц × " + money(set.price) + " = " + money(count * set.price)
        : sets.length ? "1–80 хүн, нэг хүнд 1–5 порц оруулна уу." : "Сонгох багц алга.";
      if (valid && count > RestaurantCart.limit) output.textContent += " Нэг багцаас 20 хүртэл сагсанд нэмнэ.";
      order.disabled = !valid || count > RestaurantCart.limit;
      return count;
    }
    order.addEventListener("click", () => {
      const count = updateSet();
      if (!order.disabled && addToCart(fields.set.value, count, output)) {
        order.disabled = true;
        location.assign("../booking/index.html#book");
      }
    });
    document.getElementById("set-minus").addEventListener("click", () => { fields.servings.stepDown(); updateSet(); });
    document.getElementById("set-plus").addEventListener("click", () => { fields.servings.stepUp(); updateSet(); });
    form.addEventListener("submit", event => event.preventDefault());
    form.addEventListener("input", updateSet);
    form.addEventListener("reset", () => setTimeout(updateSet));
    window.addEventListener("pageshow", updateSet);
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
