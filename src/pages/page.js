// THE ONE SCRIPT of the reading pages (content/, scripts/build-pages.mjs). The words need none of it. It brings the moving sky,
// Still and Hide in the corner where they are on every page, and the light under the chapter you are in. It keeps nothing and
// asks nobody for anything.
import { startVeil } from "../parts/veil.js";
import { startSky } from "../sky/sky.js";
import { under } from "./light.js";
import { code } from "./code.js";
import { questions } from "./questions.js";
import { cycles } from "./cycles.js";

const root = document.documentElement;
const $ = (s, from = document) => from.querySelector(s);
const make = (tag, props = {}, ...kids) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};

const sky = startSky();

/* ---- Still and Hide ---- */
{
  const still = make("button", { type: "button", className: "still", textContent: "Still" });
  const hide = make("button", { type: "button", className: "hide", textContent: "Hide" });
  const box = make("div", { className: "controls" }, still, hide);
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "This page");
  still.setAttribute("aria-pressed", "false");
  const name = document.title;
  let held = false;
  let hidden = false;
  still.onclick = () => {
    held = !held;
    still.classList.toggle("on", held);
    still.setAttribute("aria-pressed", String(held));
    root.classList.toggle("is-still", held);
    sky.hold?.(held);
  };
  hide.onclick = () => {
    hidden = !hidden;
    root.classList.toggle("is-hidden", hidden);
    hide.textContent = hidden ? "Show" : "Hide";
    document.title = hidden ? "Untitled" : name;
    show();
    sky.go();
  };
  document.body.append(box);
  // Still is there only where something moves: over the sky
  const ends = [...document.querySelectorAll(".head, .foot, .alone")];
  const near = new Set();
  const show = () => (still.hidden = hidden || !near.size);
  const eye = new IntersectionObserver((all) => {
    for (const e of all) e.isIntersecting ? near.add(e.target) : near.delete(e.target);
    show();
  });
  ends.forEach((el) => eye.observe(el));
}

// words on the light dissolve before they reach the two buttons, as on the first page
startVeil(".name, .lede, .date, .after p, .say p, .say .keys, .foot a, .foot p");

/* ---- where you are ---- */
{
  const nav = $(".chapters");
  const paper = $(".paper");
  const list = nav ? [...nav.querySelectorAll("a")] : [];
  const parts = [$(".short"), ...document.querySelectorAll(".whole section")].filter(Boolean);
  const light = nav && under(nav);
  const run = make("a", { href: "#top" });
  let here = null;
  const say = (part) => {
    if (part === here) return;
    here = part;
    const link = list.find((a) => part && a.hash === `#${part.id}`);
    for (const a of list) a === link ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
    light?.to(link ? $(".w", link) : null);
    const h = part && $("h2", part);
    run.textContent = h ? [...h.childNodes].filter((n) => !(n.classList?.contains("n"))).map((n) => n.textContent).join("").trim() : $(".name").textContent;
  };
  if (paper && parts.length) {
    // the chapter that crosses a line a quarter down the window is the one being read
    const crossing = new Set();
    const eye = new IntersectionObserver(
      (all) => {
        for (const e of all) e.isIntersecting ? crossing.add(e.target) : crossing.delete(e.target);
        const now = parts.filter((p) => crossing.has(p)).pop();
        if (now) say(now);
        else if (parts[0].getBoundingClientRect().top > 0) say(null);
      },
      { rootMargin: "-25% 0px -74.5% 0px" },
    );
    parts.forEach((p) => eye.observe(p));
    // the running head of a phone: only over paper, and it leads back to the chapters
    const bar = make("div", { className: "run" }, run);
    run.href = nav ? "#chapters" : "#top";
    if (nav) nav.id = "chapters";
    run.setAttribute("aria-label", "Back to the chapters");
    say(null);
    run.textContent = $(".name").textContent;
    document.body.append(bar);
    const edge = new IntersectionObserver(([e]) => root.classList.toggle("reading", e.isIntersecting), { rootMargin: "-1px 0px -99% 0px" });
    edge.observe(paper);
  }
  // the face can come a moment after the words
  document.fonts?.ready.then(() => light?.again());
}

/* ---- pages that do something ---- */
for (const b of document.querySelectorAll("[data-print]")) b.addEventListener("click", () => print());
({ code, questions, cycles })[root.dataset.page]?.({ $, make, under });
