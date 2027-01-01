// The founder's wordmark: a warm light drifts through the letters and follows a fine pointer. The look is locked
// (wordmark.css). It moves only while it can be seen, and stops for Still and Reduce Motion.
import { useEffect, useRef } from "react";
import { get, listen } from "../lib/store.js";

const wave = (t) => (1 - Math.cos(Math.PI * t)) / 2; // sine in and out

/** The drift: from the middle to the right in 4 s, to the left in 4 s, and back the same way. */
function drift(t) {
  const q = t % 16;
  const k = q <= 8 ? q : 16 - q;
  if (k <= 4) return { x: 50 + 20 * wave(k / 4), y: 42 + 4 * wave(k / 4) };
  return { x: 70 - 40 * wave((k - 4) / 4), y: 46 - 8 * wave((k - 4) / 4) };
}

/** `small`: the one over the hem at the end of the page; whoever hears the page has heard the name. */
export default function Wordmark({ as: Tag = "h1", small = false }) {
  const wrap = useRef(null);
  useEffect(() => {
    const el = wrap.current;
    const glow = el.querySelector(".wm-glow");
    const air = el.querySelector(".wm-air");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    // x and y are the light in the letters (percent of the word), gx and gy the glow behind them (px in the air's box)
    const at = { x: 50, y: 42, gx: 0, gy: 0 };
    const off = { x: 0, y: 0, gx: 0, gy: 0 }; // how far a pointer has led it from its drift; it goes back softly
    let aim = null;
    let until = 0;
    let t = 0;
    let last = 0;
    let raf = 0;
    let seen = true;
    let wide = air.offsetWidth;
    let tall = air.offsetHeight;
    const frame = (now) => {
      raf = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      const led = aim && now < until;
      if (!led) t += dt;
      const d = drift(t);
      d.gx = (d.x / 100) * wide;
      d.gy = (d.y / 100) * tall;
      const k = Math.exp(-dt / (led ? 0.16 : 0.28));
      for (const v in at) {
        if (led) at[v] = aim[v] + (at[v] - aim[v]) * k;
        off[v] = led ? at[v] - d[v] : off[v] * k;
        if (!led) at[v] = d[v] + off[v];
      }
      el.style.setProperty("--x", at.x.toFixed(2) + "%");
      el.style.setProperty("--y", at.y.toFixed(2) + "%");
      glow.style.transform = `translate3d(${at.gx.toFixed(1)}px,${at.gy.toFixed(1)}px,0) translate(-50%,-50%)`;
      run();
    };
    const run = () => {
      if (!raf && seen && !document.hidden && !get().still && !get().hidden) raf = requestAnimationFrame(frame);
      else if (!raf) last = 0;
    };
    el.classList.add("led");
    const eye = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      run();
    });
    eye.observe(el);
    const move = (e) => {
      const b = el.getBoundingClientRect();
      const x = Math.max(-0.1, Math.min(1.1, (e.clientX - b.left) / b.width));
      const y = Math.max(-0.2, Math.min(1.2, (e.clientY - b.top) / b.height));
      // here the pointer is mostly below the word, on the silk: in the letters the light stays at their middle then, for under
      // their line there is no more of it, and the foot of the g would be cut in two
      aim = { x: x * 100, y: Math.min(y, 0.52) * 100, gx: (x - 0.5) * b.width + wide / 2, gy: y * b.height };
      until = performance.now() + 2600;
    };
    const size = () => {
      wide = air.offsetWidth;
      tall = air.offsetHeight;
    };
    const fit = new ResizeObserver(size);
    fit.observe(air);
    if (fine) window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", run);
    const stop = listen(run);
    run();
    return () => {
      cancelAnimationFrame(raf);
      eye.disconnect();
      window.removeEventListener("pointermove", move);
      fit.disconnect();
      document.removeEventListener("visibilitychange", run);
      stop();
    };
  }, []);
  return (
    <div className={small ? "wordmark-wrap small-mark" : "wordmark-wrap"} ref={wrap} aria-hidden={small || undefined}>
      <Tag className="wordmark" aria-label={small ? undefined : "igasm"}>
        <span className="wm-base" aria-hidden="true">
          igasm
        </span>
        <span className="wm-lit" aria-hidden="true">
          igasm
        </span>
        <span className="wm-sheen" aria-hidden="true">
          igasm
        </span>
      </Tag>
      <span className="wm-air" aria-hidden="true">
        <span className="wm-glow" />
      </span>
    </div>
  );
}
