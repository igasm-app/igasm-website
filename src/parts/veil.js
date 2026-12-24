// The words leave before they reach the two buttons at the top right: a line that is pulled up to the edge of the screen
// dissolves there, line by line. Only what is in that narrow band is touched (an observer says what is), so the rest of
// the page costs nothing. The wordmark is never touched, and never comes near.
const FROM = 60; // gone here (the buttons end at 54)
const SOFT = 46; // and whole again this much lower
const BLOCKS =
  ".first, .about, .line, .go, .said, main .small, .say, .then, .face, .five, .span, .by, .side, .grid > span, .mark, .tonight, .ask-who, .who h3, .who li, .who .plain, .app-in > *, .ring .in > p, .foot a, .foot p";

export function startVeil() {
  if (!("IntersectionObserver" in window)) return () => {};
  const inset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top")) || 0;
  const from = FROM + inset;
  const band = from + SOFT;
  const near = new Set();
  let raf = 0;
  const draw = () => {
    raf = 0;
    // read everything, then write
    const list = [...near].map((el) => [el, el.getBoundingClientRect()]);
    for (const [el, b] of list) {
      const a = from - b.top;
      const m = a > -SOFT && b.top < band ? `linear-gradient(to bottom, transparent ${a.toFixed(1)}px, #000 ${(a + SOFT).toFixed(1)}px)` : "";
      if (el.style.maskImage !== m) {
        el.style.webkitMaskImage = m;
        el.style.maskImage = m;
      }
    }
  };
  const ask = () => {
    if (!raf && near.size) raf = requestAnimationFrame(draw);
  };
  const eye = new IntersectionObserver(
    (all) => {
      for (const e of all) {
        if (e.isIntersecting) near.add(e.target);
        else {
          near.delete(e.target);
          // gone past the top it stays dark; below the band it is whole
          const m = e.boundingClientRect.top < from ? "linear-gradient(transparent, transparent)" : "";
          e.target.style.webkitMaskImage = m;
          e.target.style.maskImage = m;
        }
      }
      ask();
    },
    { rootMargin: `40px 0px -${Math.max(0, 100 - ((band + 40) / window.innerHeight) * 100).toFixed(2)}% 0px` },
  );
  const look = () => document.querySelectorAll(BLOCKS).forEach((el) => eye.observe(el));
  look();
  // only when words are added: the running clock changes its digits in place
  const more = new MutationObserver((all) => all.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1)) && look());
  more.observe(document.querySelector("main"), { childList: true, subtree: true });
  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", ask);
  return () => {
    eye.disconnect();
    more.disconnect();
    window.removeEventListener("scroll", ask);
    window.removeEventListener("resize", ask);
  };
}
