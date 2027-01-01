// THE SKY over the reading pages: the founder's gradient (gradient.js), drawn only where it can be seen. It begins at the
// moment the page asks for (data-at), moves 30 times a second, as in the app, and costs nothing while the paper covers it,
// while the tab is away, while the visitor holds it still. With Reduce Motion it is one still of that same moment.
import { gradient } from "./gradient.js";

const root = document.documentElement;

/** `rows`: on the first page the covers say what of it is seen (null: nothing), on the others the paper does. `each`: so many
 *  milliseconds lie between two pictures. */
export function startSky({ rows: asked, each = 31 } = {}) {
  const box = document.querySelector(".sky");
  const paper = document.querySelector(".paper");
  if (!box) return { go() {} };
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const spare = navigator.connection?.saveData === true;
  let canvas = null;
  let light = null;
  const [phone, desk = phone] = (root.dataset.at || "10").split(" ").map(Number);
  let seconds = innerWidth < 760 ? phone : desk;
  let wide = 0;
  let high = 0;
  let raf = 0;
  let last = 0;
  let held = false; // Still
  let whole = false; // one full picture is there, so a held sky needs no other

  /** The rows of the window where the sky is seen, with some to spare: a finger is faster than thirty pictures a second. */
  const seen = () => {
    if (asked) return asked();
    if (!paper || root.classList.contains("is-hidden")) return [0, high];
    const b = paper.getBoundingClientRect();
    const over = b.top > 0;
    const under = b.bottom < high;
    if (over && under) return [0, high];
    if (over) return [0, b.top + high * 0.35];
    return under ? [b.bottom - high * 0.35, high] : null;
  };
  const frame = (now) => {
    raf = 0;
    if (!light.ready()) return go();
    const rows = seen();
    const moving = !held && !calm.matches && !spare;
    if (document.hidden || !rows || (!moving && whole)) return void (last = 0);
    if (moving && last && now - last < each) return go();
    if (moving && last) seconds += Math.min(0.1, (now - last) / 1000);
    last = now;
    light.draw(seconds, ...(moving ? rows : [0, high]));
    whole = !moving;
    if (!box.classList.contains("up")) {
      box.classList.add("up");
      // the still that stood for it goes once it is there again
      setTimeout(() => light && root.classList.remove("no-light"), 1000);
    }
    if (moving) go();
  };
  const go = () => {
    if (light && !raf) raf = requestAnimationFrame(frame);
  };
  const size = () => {
    if (!light) return;
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!w || !h || (w === wide && h === high)) return;
    wide = w;
    high = h;
    whole = false;
    light.size(w, h);
    go();
  };
  /** A still picture of it stands there while there is none: no WebGL, or the phone has taken the graphics away. */
  const none = () => {
    cancelAnimationFrame(raf);
    canvas.remove();
    light = null;
    raf = wide = high = 0;
    box.classList.remove("up");
    root.classList.add("no-light");
  };
  let chances = 5;
  const open = () => {
    if (light || !chances || document.hidden) return;
    chances--;
    canvas = document.createElement("canvas");
    try {
      light = gradient(canvas);
    } catch {
      light = null;
    }
    if (!light) {
      chances = 0;
      return none();
    }
    box.append(canvas);
    size();
    // taken away, mostly while the page is in the background: it comes back as soon as somebody is here
    canvas.addEventListener("webglcontextlost", (e) => {
      if (e.target !== canvas) return;
      none();
      setTimeout(open, 400);
    });
  };
  const begin = () => {
    open();
    new ResizeObserver(size).observe(box);
    calm.addEventListener?.("change", go);
    document.addEventListener("visibilitychange", () => (light ? go() : open()));
    // the paper's edge comes into the window or leaves it
    if (paper) {
      const eye = new IntersectionObserver(go);
      for (const el of document.querySelectorAll(".head, .foot")) eye.observe(el);
    }
  };
  // the words first: the light is asked for once they have been painted
  requestAnimationFrame(() => setTimeout(begin));
  return {
    go,
    hold(on) {
      held = on;
      whole = false;
      last = 0;
      go();
    },
  };
}
