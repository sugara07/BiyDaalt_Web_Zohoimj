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
  document.getElementById("voteSummary").textContent = total === 0 ? " · Одоогоор санал өгөөгүй." : ", Бууз " + buuzPercent + "%, Хуушуур " + huushuurPercent + "%";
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
