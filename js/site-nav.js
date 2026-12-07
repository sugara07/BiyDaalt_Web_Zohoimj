"use strict";

// Without JavaScript both navigation lists remain ordinary visible HTML links.
const masthead = document.querySelector(".site-masthead");
const primary = masthead.querySelector(".primary-links");
const sectionBand = masthead.querySelector(".section-links-band");
const compactNav = window.matchMedia("(max-width: 850px)");

function navButton(label, target, id, className) {
  const button = document.createElement("button");
  target.id = id;
  button.type = "button";
  button.className = "nav-toggle " + className;
  button.textContent = label;
  button.setAttribute("aria-controls", id);
  primary.before(button);
  return button;
}

const sectionLabel = sectionBand.querySelector("nav").getAttribute("aria-label");
const menuButton = navButton("Цэс", primary, "primary-navigation", "menu-toggle");
const sectionButton = navButton(sectionLabel.replace(" хэсгийн хуудаснууд", ""),
  sectionBand, "section-navigation", "section-toggle");
sectionButton.setAttribute("aria-label", sectionLabel);

function showSection(open) {
  sectionBand.hidden = !open;
  sectionButton.setAttribute("aria-expanded", String(open));
}

function showPrimary(open) {
  primary.hidden = !open;
  menuButton.setAttribute("aria-expanded", String(open));
}

function resetNavigation() {
  const wide = !compactNav.matches;
  menuButton.hidden = wide;
  sectionButton.hidden = wide;
  showPrimary(wide);
  showSection(wide);
}

menuButton.addEventListener("click", () => showPrimary(primary.hidden));
sectionButton.addEventListener("click", () => showSection(sectionBand.hidden));
masthead.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !compactNav.matches) return;
  const inPrimary = primary.contains(event.target) || event.target === menuButton;
  if (!primary.hidden && (inPrimary || sectionBand.hidden)) {
    showPrimary(false);
    menuButton.focus();
  } else if (!sectionBand.hidden) {
    showSection(false);
    sectionButton.focus();
  }
});
document.addEventListener("click", event => {
  if (compactNav.matches && !masthead.contains(event.target)) resetNavigation();
});
compactNav.addEventListener("change", resetNavigation);
masthead.classList.add("nav-ready");
resetNavigation();
