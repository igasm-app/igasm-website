// The words leave before they reach the two buttons at the top right: a line that is pulled up to the edge of the screen
// dissolves there, line by line. A solid piece (a button) goes as one, and the tail of a y or a p goes with its word. Only
// what is in that narrow band is touched (an observer says what is), so the rest of the page costs nothing. The wordmark
// is never touched, and never comes near.
const FROM = 60; // gone here (the buttons end at 54)
const SOFT = 46; // and whole again this much lower
const BLOCKS =
  ".first, .about, .line, .go, .said, main .small, .say, .then, .face, .five, .span, .by, .side, .grid > span, .mark, .tonight, .ask-who, .who h3, .who li, .who .plain, .app-in > *, .ring .in > p, .foot a, .foot p";

const PIECES = ".go, .app-go, .app-tabs, .app-key";
/** How far the base line of a serif line stands above the foot of its box (the face is 0.99 above it and 0.31 below). */
const hangs = (el) => {
  const css = getComputedStyle(el);
  const size = parseFloat(css.fontSize);
  return css.fontFamily.includes("Serif") ? parseFloat(css.paddingBottom) + (parseFloat(css.lineHeight) - size * 1.3) / 2 + size * 0.31 : null;
};
const soft = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

/** `blocks`: the words of a page that can be pulled up to the buttons. The first page's are above. */
export function startVeil(blocks = BLOCKS) {
  if (!("IntersectionObserver" in window)) return () => {};
  const inset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top")) || 0;
  const from = FROM + inset;
  const band = from + SOFT;
  const near = new Set();
  const foot = new WeakMap(); // "piece", or how far the base line stands above the foot, or null for small words
  let raf = 0;
  const draw = () => {
    raf = 0;
    // at rest every word is whole, however high it stands: the line comes down with the first pull
    const line = from - Math.max(0, 1 - window.scrollY / 56) * band;
    // read everything, then write
    const list = [...near].map((el) => [el, el.getBoundingClientRect()]);
    for (const [el, b] of list) {
      const a = line - b.top;
      let m = "";
      if (foot.get(el) === "piece") {
        const k = soft((b.top - line) / 56);
        if (k < 1) m = `linear-gradient(rgba(0,0,0,${k.toFixed(3)}),rgba(0,0,0,${k.toFixed(3)}))`;
      } else if (a > -SOFT && b.top < band) {
        const k = foot.get(el) == null ? 1 : soft((b.bottom - foot.get(el) - line - 10) / 44);
        m = `linear-gradient(to bottom, transparent ${a.toFixed(1)}px, rgba(0,0,0,${k.toFixed(3)}) ${(a + SOFT).toFixed(1)}px)`;
      }
      if (el.style.maskImage !== m) {
        el.style.webkitMaskImage = m;
        el.style.maskImage = m;
      }
    }
  };
  const ask = () => {
    if (!raf && near.size) raf = requestAnimationFrame(draw);
  };
  const seen = (all) => {
    for (const e of all) {
      if (e.isIntersecting) {
        near.add(e.target);
        foot.set(e.target, e.target.matches(PIECES) ? "piece" : hangs(e.target));
      } else {
        near.delete(e.target);
        // gone past the top it stays dark; below the band it is whole, and so is what is not shown at all yet
        const m = e.boundingClientRect.height && e.boundingClientRect.top < from ? "linear-gradient(transparent, transparent)" : "";
        e.target.style.webkitMaskImage = m;
        e.target.style.maskImage = m;
      }
    }
    ask();
  };
  // whoever leaps back to the top passes no band: what comes from above it to below it in one step is whole again
  const back = (all) => {
    for (const e of all) if (!e.isIntersecting && e.target.style.maskImage) e.target.style.webkitMaskImage = e.target.style.maskImage = "";
  };
  let eye;
  let above;
  let tall = 0;
  const look = () => document.querySelectorAll(blocks).forEach((el) => (eye.observe(el), above.observe(el)));
  // the observer's band is measured from the bottom of the window, so a new height needs a new observer
  const watch = () => {
    if (window.innerHeight === tall) return ask();
    tall = window.innerHeight;
    eye?.disconnect();
    above?.disconnect();
    near.clear();
    const low = `${Math.min(0, Math.round(band + 40 - tall))}px`;
    eye = new IntersectionObserver(seen, { rootMargin: `40px 0px ${low} 0px` });
    above = new IntersectionObserver(back, { rootMargin: `1000000px 0px ${low} 0px` });
    look();
  };
  watch();
  // only when words are added: the running clock changes its digits in place
  const more = new MutationObserver((all) => all.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1)) && look());
  more.observe(document.querySelector("main"), { childList: true, subtree: true });
  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", watch);
  return () => {
    eye.disconnect();
    above.disconnect();
    more.disconnect();
    window.removeEventListener("scroll", ask);
    window.removeEventListener("resize", watch);
  };
}
