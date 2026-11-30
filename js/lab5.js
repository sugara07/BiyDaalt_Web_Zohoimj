let buuz = 0;
let huushuur = 0;

function updateResult() {
  const total = buuz + huushuur;
  let buuzWidth = 50;
  let huushuurWidth = 50;

  if (total > 0) {
    buuzWidth = buuz / total * 100;
    huushuurWidth = huushuur / total * 100;
  }

  // Дэлгэцийн хувийг бүхэлд тоймлох боловч зурвасын өргөнийг тоймлохгүй.
  const buuzPercent = Math.round(buuzWidth);
  const huushuurPercent = 100 - buuzPercent;

  document.getElementById("buuzCount").textContent = buuz;
  document.getElementById("huushuurCount").textContent = huushuur;
  document.getElementById("totalCount").textContent = total;
  document.getElementById("buuzPercent").textContent = buuzPercent + "%";
  document.getElementById("huushuurPercent").textContent = huushuurPercent + "%";
  document.getElementById("buuzBar").style.width = buuzWidth + "%";
  document.getElementById("huushuurBar").style.width = huushuurWidth + "%";
}

document.getElementById("buuzButton").addEventListener("click", function () {
  buuz++;
  updateResult();
});

document.getElementById("huushuurButton").addEventListener("click", function () {
  huushuur++;
  updateResult();
});

document.getElementById("resetButton").addEventListener("click", function () {
  buuz = 0;
  huushuur = 0;
  updateResult();
});

updateResult();
