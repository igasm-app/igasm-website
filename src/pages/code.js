// THE PAGE OF A CODE (igasm.in/c#K7Q2-M9XA). The code stands behind the # of the address, so the browser never sends it to
// anybody, and neither do we. Two lights stand between its halves: whoever sent it is lit, and the other one is you.
import { appLink, groups, readFragment } from "../lib/inviteCode.js";
import { draw } from "./light.js";

export function code({ $ }) {
  const box = $(".code");
  const four = box.querySelectorAll(".four");
  const lights = box.querySelectorAll(".two i");
  const title = $(".name");
  const name = title.textContent;
  box.classList.toggle("is-out", /^https:/.test($(".out .quiet-key").getAttribute("href")));

  const show = () => {
    const found = readFragment(location.hash);
    const mine = found?.kind === "room";
    const state = mine ? "code" : location.hash.length > 1 ? "wrong" : "none";
    box.dataset.state = state;
    title.textContent = { code: name, wrong: "This code is not whole.", none: "A code opens a room." }[state];
    const parts = mine ? groups(found.code) : ["", ""];
    four.forEach((el, i) => (el.textContent = parts[i]));
    $(".sr", box).textContent = mine ? `Code: ${[...found.code].join(", ")}.` : "";
    for (const a of box.querySelectorAll(".open")) a.href = mine ? appLink(found.code) : "/";
    if (mine) light();
  };
  const light = () => {
    const r = parseFloat(getComputedStyle(lights[0]).width) / 2;
    lights.forEach((el, i) => {
      for (const lit of [false, true]) {
        const c = el.children[+lit] || el.appendChild(document.createElement("canvas"));
        const side = r * 9;
        draw(c, side, side, "eclipse", { uC: [side / 2, side / 2], uH: [r, r], uR: r, uS: lit ? 1 : 0.1, uHue: i ? 0.86 : 0.42, uAt: i ? 0.02 : 0.52, uCover: 1, uRim: 0.4, uRun: 0, uSeed: i });
      }
      if (el.children[0].width) el.classList.add("drawn");
    });
    lights[0].classList.add("lit");
  };
  // your own light comes on when you go in
  for (const a of box.querySelectorAll(".open")) a.addEventListener("click", () => lights[1].classList.add("lit"));
  addEventListener("hashchange", show);
  show();
}
