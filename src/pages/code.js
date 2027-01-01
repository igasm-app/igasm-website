// THE PAGE OF A CODE (igasm.in/c#K7Q2-M9XA). The code stands behind the # of the address, so the browser never sends it to
// anybody, and neither do we. It is what lies under the covers here: something small that shines through the silk, with the
// letters over it. Without a code the bed is made, and the page says what one is.
import { appLink, groups, readFragment } from "../lib/inviteCode.js";

export function code({ $, bed }) {
  const box = $(".code");
  const letters = $(".letters", box);
  const fours = [...letters.querySelectorAll(".four")];
  const spoken = $(".sr", letters);
  const said = $(".said", box);
  const title = $(".name");
  /** The page's name in each of its states, and how wide it is (--w, as scripts/build-pages.mjs works it out for the first). */
  const NAMES = { code: [title.textContent, ""], wrong: ["This code is not whole.", "7.25"], none: ["A code opens a room.", "6.85"] };
  let mine = null; // the code, once it is there
  box.classList.toggle("is-out", /^https:/.test($(".out .second").getAttribute("href")));

  const thing = bed.under({
    el: letters,
    round: 26,
    turn: (-5 * Math.PI) / 180, // somebody left it there
    lamp: (x, y) => [x * -0.3, y * -0.62, y * 0.78],
    foot: (x, y) => [x * 0.52, y * -0.4, y * 0.72],
    words: () => fours[0].getBoundingClientRect().top - 6,
    fade: 84,
  });

  const read = () => {
    const found = readFragment(location.hash);
    mine = found?.code || null;
    const long = found?.kind === "invite"; // 24 letters: a partner's invite, for as long as the app makes them
    const state = mine ? "code" : location.hash.length > 1 ? "wrong" : "none";
    box.dataset.state = state;
    box.dataset.kind = found?.kind || "";
    title.textContent = NAMES[state][0];
    title.style.setProperty("--w", NAMES[state][1]);
    const parts = mine ? groups(mine) : [];
    fours.forEach((el, i) => (el.textContent = long ? parts.slice(i * 3, i * 3 + 3).join(" ") : parts[i] || ""));
    spoken.textContent = mine ? `Code: ${[...mine].join(", ")}. Copy it` : "";
    letters.disabled = !mine;
    said.textContent = "";
    for (const a of box.querySelectorAll(".open")) a.href = mine ? appLink(mine) : "/";
    thing.shine(!!mine);
  };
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
}
