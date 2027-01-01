// THE ONE SCRIPT of the reading pages (content/, scripts/build-pages.mjs). The words need none of it. It brings the living
// cloth and the moving sky, Hide, and the mark that holds them still. It keeps nothing and asks nobody for anything.
import { EYE, HOLDS, cover } from "../parts/notes.js";
import { startSky } from "../sky/sky.js";
import { startBed } from "./bed.js";
import { code } from "./code.js";
import { cycles } from "./cycles.js";
import { questions } from "./questions.js";

const root = document.documentElement;
const $ = (s, from = document) => from.querySelector(s);
const make = (tag, props = {}, ...kids) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};
const drawn = (side, inner) => `<svg viewBox="0 0 ${side} ${side}" width="${side}" height="${side}" aria-hidden="true">${inner}</svg>`;

const bed = startBed({ pulled: () => hides(false) });
const sky = startSky({ rows: bed.sky });
bed.onHem = sky.go;

/* ---- Hide: the covers go over the whole page, and the tab is a page of notes ---- */
const eye = make("button", { type: "button", className: "hide", innerHTML: drawn(28, `<path class="lid" d="${EYE.lid}"/><circle class="iris" cx="${EYE.iris[0]}" cy="${EYE.iris[1]}" r="${EYE.iris[2]}"/><path class="shut" d="${EYE.shut}"/>`) });
eye.setAttribute("aria-label", "Hide");
eye.setAttribute("aria-keyshortcuts", "Escape");
$("main").before(eye);
let uncover = null;
function hides(on) {
  if (on === !!uncover) return;
  if (on) uncover = cover([$("main"), $(".foot")]);
  else uncover = void uncover();
  eye.setAttribute("aria-label", on ? "Show" : "Hide");
  bed.cover(on);
  sky.go();
}
eye.onclick = () => hides(!uncover);
addEventListener("keydown", (e) => e.key === "Escape" && !e.defaultPrevented && !e.isComposing && hides(!uncover));

/* ---- and the mark in the foot that holds the moving picture still (WCAG 2.2.2) ---- */
let held = false;
const holds = make("button", { type: "button", className: "holds", innerHTML: drawn(16, `<path d="${HOLDS.off}"/>`) });
holds.setAttribute("aria-label", "Hold the moving picture still");
holds.setAttribute("aria-pressed", "false");
holds.onclick = () => {
  held = !held;
  holds.setAttribute("aria-pressed", String(held));
  $("path", holds).setAttribute("d", held ? HOLDS.on : HOLDS.off);
  root.classList.toggle("is-still", held);
  sky.hold(held);
};
$(".foot p").append(holds);

/* ---- pages that do something ---- */
for (const b of document.querySelectorAll("[data-print]")) b.addEventListener("click", () => print());
({ code, questions, cycles })[root.dataset.page]?.({ $, make, bed });
if (import.meta.env?.DEV) window.__bed = bed;
