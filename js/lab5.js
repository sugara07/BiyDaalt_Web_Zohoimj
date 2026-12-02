const pollNames = { buuz: "Бууз", khuushuur: "Хуушуур" };
let buuz = 0;
let huushuur = 0;

function updateResult() {
  const total = buuz + huushuur;
  let buuzWidth = 50;
  let huushuurWidth = 50;

  if (total > 0) {
    buuzWidth = (buuz / total) * 100;
    huushuurWidth = (huushuur / total) * 100;
  }

  const buuzPercent = Math.round(buuzWidth);
  const huushuurPercent = 100 - buuzPercent;

  document.getElementById("buuzCount").textContent = buuz;
  document.getElementById("huushuurCount").textContent = huushuur;
  document.getElementById("totalCount").textContent = total;
  document.getElementById("voteSummary").textContent = total === 0 ? " · Одоогоор санал өгөөгүй." : ", " + pollNames.buuz + " " + buuzPercent + "%, " + pollNames.khuushuur + " " + huushuurPercent + "%";
  document.getElementById("buuzPercent").textContent = buuzPercent + "%";
  document.getElementById("huushuurPercent").textContent = huushuurPercent + "%";

  // Зураг бүрт хамгийн багадаа 30% зай үлдээнэ.
  document.getElementById("buuzBar").style.width = (30 + buuzWidth * 0.4) + "%";
  document.getElementById("huushuurBar").style.width = (30 + huushuurWidth * 0.4) + "%";
  document.getElementById("buuzMeter").style.width = buuzWidth + "%";
  document.getElementById("huushuurMeter").style.width = huushuurWidth + "%";
}

document.getElementById("buuzButton").addEventListener("click", function () {
  buuz += 1;
  updateResult();
});

document.getElementById("huushuurButton").addEventListener("click", function () {
  huushuur += 1;
  updateResult();
});

document.getElementById("resetButton").addEventListener("click", function () {
  buuz = 0;
  huushuur = 0;
  updateResult();
});

updateResult();

RestaurantCart.load().then(({items}) => {
  for (const card of document.querySelectorAll(".lab5-card[data-food-id]")) {
    const item = items.find(food => food.id === card.dataset.foodId);
    if (!item) continue;
    pollNames[item.id] = item.name;
    card.querySelector("h3").textContent = item.name;
    card.querySelector("p").textContent = item.serving + " · " + item.price.toLocaleString("en-US") + "₮";
    card.querySelector("button").textContent = item.name + " сонгох";
    const bar = document.getElementById(item.id === "buuz" ? "buuzBar" : "huushuurBar");
    bar.querySelector(".lab5-visual-title").textContent = item.name;
  }
  updateResult();
}).catch(() => {
  for (const card of document.querySelectorAll(".lab5-card")) card.querySelector("p").textContent = "Цэсийн үнэ түр ачаалагдсангүй.";
});
