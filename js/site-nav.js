"use strict";

// The HTML links also work with JavaScript switched off.
const masthead = document.querySelector(".site-masthead");
const primary = masthead.querySelector(".primary-links");
const sectionBand = masthead.querySelector(".section-links-band");
const compactNav = window.matchMedia("(max-width: 850px)");

function navButton(label, target, id) {
  const button = document.createElement("button");
  target.id = id;
  button.type = "button";
  button.className = "nav-toggle";
  button.textContent = label;
  button.setAttribute("aria-controls", id);
  button.setAttribute("aria-expanded", "false");
  return button;
}

const menuButton = navButton("Цэс", primary, "primary-navigation");
const sectionButton = navButton("Дэд цэс", sectionBand, "section-navigation");
menuButton.classList.add("menu-toggle");
sectionButton.classList.add("section-toggle");
primary.before(menuButton);
primary.after(sectionButton);

function showSection(open) {
  sectionBand.hidden = !open;
  sectionButton.setAttribute("aria-expanded", String(open));
}

function showPrimary(open) {
  menuButton.hidden = !compactNav.matches;
  primary.hidden = !open;
  sectionButton.hidden = !open;
  menuButton.setAttribute("aria-expanded", String(open));
  if (!open) showSection(false);
}

function resetNavigation() {
  showSection(false);
  showPrimary(!compactNav.matches);
}

menuButton.addEventListener("click", () => showPrimary(primary.hidden));
sectionButton.addEventListener("click", () => showSection(sectionBand.hidden));
masthead.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (!sectionBand.hidden) {
    showSection(false);
    sectionButton.focus();
  } else if (compactNav.matches && !primary.hidden) {
    showPrimary(false);
    menuButton.focus();
  }
});
document.addEventListener("click", event => {
  if (!masthead.contains(event.target)) resetNavigation();
});
compactNav.addEventListener("change", resetNavigation);
masthead.classList.add("nav-ready");
resetNavigation();
