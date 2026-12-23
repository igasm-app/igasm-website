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

export default function Wordmark({ as: Tag = "h1" }) {
  const wrap = useRef(null);
  useEffect(() => {
    const el = wrap.current;
    const glow = el.querySelector(".wm-glow");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const at = { x: 50, y: 42 };
    let aim = null;
    let until = 0;
    let t = 0;
    let last = 0;
    let raf = 0;
    let seen = true;
    let box = el.getBoundingClientRect();
    const frame = (now) => {
      raf = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      const led = aim && now < until;
      if (!led) t += dt;
      const to = led ? aim : drift(t);
      // half a second to reach the pointer, and the same ease back into the drift
      const k = 1 - Math.exp(-dt / (led ? 0.16 : 0.28));
      at.x += (to.x - at.x) * k;
      at.y += (to.y - at.y) * k;
      el.style.setProperty("--x", at.x.toFixed(2) + "%");
      el.style.setProperty("--y", at.y.toFixed(2) + "%");
      glow.style.transform = `translate3d(${((at.x / 100) * box.width).toFixed(1)}px,${((at.y / 100) * box.height).toFixed(1)}px,0) translate(-50%,-50%)`;
      run();
    };
    const run = () => {
      if (!raf && seen && !document.hidden && !get().still && !get().hidden) raf = requestAnimationFrame(frame);
      else if (!raf) last = 0;
    };
    el.classList.add("led");
    const eye = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      box = el.getBoundingClientRect();
      run();
    });
    eye.observe(el);
    const move = (e) => {
      const b = el.getBoundingClientRect();
      aim = { x: Math.max(-10, Math.min(110, ((e.clientX - b.left) / b.width) * 100)), y: Math.max(-20, Math.min(120, ((e.clientY - b.top) / b.height) * 100)) };
      until = performance.now() + 2600;
    };
    const size = () => {
      box = el.getBoundingClientRect();
    };
    const fit = new ResizeObserver(size);
    fit.observe(el);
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
    <div className="wordmark-wrap" ref={wrap}>
      <Tag className="wordmark" aria-label="igasm">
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
      <span className="wm-glow" aria-hidden="true" />
    </div>
  );
}
