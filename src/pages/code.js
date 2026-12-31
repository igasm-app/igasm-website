// THE PAGE OF A CODE (igasm.in/c#K7Q2-M9XA). The code stands behind the # of the address, so the browser never sends it to
// anybody, and neither do we. Two warm discs lie under one lit sheet, each with half of the code: the left one is whoever sent
// it, the other one is you. You slip in beside them; without a code you stay under the covers. A finger on a disc warms it.
import { appLink, groups, readFragment } from "../lib/inviteCode.js";
import { PAIR, SHEET } from "../lights/bed.js";
import { draw, still, teach } from "./light.js";

teach("pair", PAIR);
teach("sheet", SHEET);

export function code({ $, make }) {
  const head = $(".head");
  const box = $(".code");
  const letters = $(".letters", box);
  const discs = [...letters.querySelectorAll(".disc")];
  const fours = [...letters.querySelectorAll(".four")];
  const spoken = $(".sr", letters);
  const say = $(".say", box);
  const said = $(".said", box);
  const title = $(".name");
  const name = title.textContent;
  const pair = make("canvas", { className: "pair" });
  const sheet = make("canvas", { className: "sheet" });
  let mine = null; // the code, once it is there
  let at = null; // where everybody lies
  let come = 0; // 0: you are under the covers, 1: beside the other one
  let since = 0;
  let raf = 0;
  let last = 0;
  const finger = { x: 0, y: 0, now: 0, to: 0 };
  box.classList.toggle("is-out", /^https:/.test($(".out .quiet-key").getAttribute("href")));

  /* ---- what the address says ---- */
  const read = () => {
    const found = readFragment(location.hash);
    mine = found?.code || null;
    const long = found?.kind === "invite"; // 24 letters: a partner's invite, for as long as the app makes them
    const state = mine ? "code" : location.hash.length > 1 ? "wrong" : "none";
    box.dataset.state = state;
    box.dataset.kind = found?.kind || "";
    $(".long", box).textContent = long ? groups(mine).join(" ") : "";
    title.textContent = { code: name, wrong: "This code is not whole.", none: "A code opens a room." }[state];
    const halves = mine && !long ? groups(mine) : ["", ""];
    fours.forEach((el, i) => (el.textContent = halves[i]));
    spoken.textContent = mine ? `Code: ${[...mine].join(", ")}. Copy it` : "";
    letters.disabled = !mine;
    letters.setAttribute("aria-hidden", String(!mine)); // without a code it is a picture
    said.textContent = "";
    for (const a of box.querySelectorAll(".open")) a.href = mine ? appLink(mine) : "/";
    come = mine && still() ? 1 : 0;
    since = 0;
    lay();
  };

  /* ---- the picture ---- */
  const lay = () => {
    // wide letters make both halves smaller, never one of them
    for (const el of fours) el.style.fontSize = "";
    const room = Math.min(...fours.map((el, i) => (el.offsetWidth ? (discs[i].offsetWidth * 0.76) / el.offsetWidth : 1)));
    if (room < 1) for (const el of fours) el.style.fontSize = `${(parseFloat(getComputedStyle(el).fontSize) * room).toFixed(1)}px`;
    const spots = discs.map((d) => ({ r: d.offsetWidth / 2, x: d.offsetLeft + d.offsetWidth / 2, y: d.offsetTop + d.offsetHeight / 2 }));
    const [a, b] = spots;
    const w = head.clientWidth;
    const h = head.clientHeight;
    const k = a.r / 84;
    const hem = Math.round(Math.max(a.y + a.r, b.y + b.r) - 17 * k);
    const top = hem - 92;
    const beside = say.offsetTop + say.offsetHeight / 2 > hem && say.offsetLeft + say.offsetWidth < a.x - a.r; // a desk: the words are not under the lamps
    at = { a, b, k, hem };
    const words = say.offsetTop - top;
    // on a phone the lamps lie close under the hem, so their light is out before the words begin
    const [low, wide_] = beside ? [96, 74] : [46, 56];
    const drawn = draw(sheet, w, h - top, "sheet", {
      uHem: hem - top,
      uL0: [a.x, hem - top + low * k, wide_ * k, 1.05],
      uL1: [b.x, hem - top + (low + 8) * k, wide_ * 0.9 * k, 1],
      uWords: [words, beside ? say.offsetLeft + say.offsetWidth : 9e3],
      uU: Math.min(w, 560 * k) / 171,
      uFold: 70 * k,
      uWeave: Math.max(1.15, 2.3 / Math.min(2, window.devicePixelRatio || 1)),
      uEnd: Math.min(220, (h - top) * 0.34),
      uSeeds: [3.7, 0],
    }, 2);
    if (!drawn) return;
    sheet.style.top = `${top}px`;
    head.append(pair, sheet);
    head.classList.add("lit");
    go();
  };

  const people = () => {
    const { a, b, k, hem } = at;
    // you come up from under the sheet, and the other one makes room
    const under = mine ? 1 - come : 1;
    const mineY = b.y + under * (mine ? hem + b.r * 1.15 - b.y : hem + b.r * 0.5 - b.y);
    const aside = under * (mine ? 10 : 0) * k;
    const box_ = { x: Math.floor(a.x - a.r - 60 * k), y: Math.floor(Math.min(a.y - a.r, b.y - b.r) - 60 * k) };
    box_.w = Math.ceil(b.x + b.r + 60 * k - box_.x);
    box_.h = Math.ceil(hem + 34 * k - box_.y);
    draw(pair, box_.w, box_.h, "pair", {
      uOne: [a.x + aside - box_.x, a.y - box_.y, a.r, 0.15],
      uTwo: [b.x - box_.x, mineY - box_.y, b.r, 0.1],
      uHem: hem - box_.y,
      uUnder: 0.8,
      uFinger: [finger.x - box_.x, finger.y - box_.y, finger.now],
    }, 2);
    pair.style.left = `${box_.x}px`;
    pair.style.top = `${box_.y}px`;
    discs[0].style.transform = aside ? `translateX(${aside.toFixed(2)}px)` : "";
    discs[1].style.transform = under ? `translateY(${(mineY - b.y).toFixed(2)}px)` : "";
    discs[1].style.opacity = under > 0.5 ? 0 : "";
  };

  const frame = (now) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    since += dt;
    if (mine && come < 1) {
      const t = Math.max(0, since - 0.45) * 6.4;
      come = 1 - (1 + t) * Math.exp(-t);
      if (come > 0.9994) come = 1;
    }
    // quick to come, slow to go, as on skin
    finger.now += (finger.to - finger.now) * (1 - Math.exp(-dt / (finger.to > finger.now ? 0.07 : 0.5)));
    if (!finger.to && finger.now < 0.006) finger.now = 0;
    people();
    if ((mine && come < 1) || Math.abs(finger.to - finger.now) > 0.004) go();
    else last = 0;
  };
  const go = () => {
    if (at && !raf) raf = requestAnimationFrame(frame);
  };

  /* ---- a finger ---- */
  const touch = (much) => (e) => {
    const o = head.getBoundingClientRect();
    Object.assign(finger, { x: e.clientX - o.left, y: e.clientY - o.top, to: much ?? (e.buttons || e.pointerType === "touch" ? 1 : 0.55) });
    go();
  };
  letters.addEventListener("pointerdown", touch(1));
  letters.addEventListener("pointermove", touch());
  for (const end of ["pointerup", "pointercancel", "pointerleave"]) letters.addEventListener(end, (e) => ((finger.to = end === "pointerup" && e.pointerType === "mouse" ? 0.55 : 0), go()));
  letters.addEventListener("click", async () => {
    if (!mine) return;
    try {
      await navigator.clipboard.writeText(groups(mine).join("-"));
      said.textContent = "Copied.";
    } catch {
      said.textContent = "Copying did not work here. The code stays on this page.";
    }
  });
  for (const a of box.querySelectorAll(".open"))
    a.addEventListener("click", () => {
      const before = Date.now();
      setTimeout(() => document.visibilityState === "visible" && Date.now() - before < 4000 && (said.textContent = "Nothing opened? Then igasm is not on this phone yet."), 1600);
    });

  read();
  addEventListener("hashchange", read);
  let wide = 0;
  let high = 0;
  new ResizeObserver(() => {
    if (head.clientWidth === wide && head.clientHeight === high) return;
    wide = head.clientWidth;
    high = head.clientHeight;
    lay();
  }).observe(head);
  document.fonts?.ready.then(lay);
}
