// THE BED OF THE READING PAGES: the home page's one cloth (src/bed), its hem at a fifth of the window, and nothing in it that
// moves but for a hand. The words scroll over it as on any page. At the hem they go out because the same picture lies there
// once more, over them (.hem, book.css): no word is touched, and no script runs while somebody reads.
import { blush } from "../bed/blush.js";
import { falls, openCloth } from "../bed/cloth.js";
import { FOLDS, GONE, HAND, OUT, SEWN, Spring, clamp, ease, pace, soft } from "../bed/motion.js";

/** For long texts the cloth lies calmer than at home: shallower folds, and it is night sooner under the words. */
const CALM = { plain: 0.34, night: 1.5 };
const NOTHING = { thing: [-4000, -4000, 1, 0], body: [20, 20, 6, 0], lift: 0, lamp: [0, 0, 1, 0], foot: [0, 0, 1, 0] };
const LIGHT = pace(0.6);

/** `pulled`: somebody has pulled the covers down again. */
export function startBed({ pulled }) {
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const contrast = matchMedia("(prefers-contrast: more)");
  const bed = document.querySelector(".cloth");
  const front = document.querySelector(".hem");
  const stills = document.querySelectorAll(".laid");
  const finger = blush();
  const lights = []; // { el, on }: a light under words that were chosen
  let thing = null; // what lies under the cloth, and its light: /c
  let canvas = null;
  let over = null;
  let cloth = null;
  let alive = false; // it has taken the still picture's place

  const win = { w: 0, tall: 0, dense: 1 };
  let rest = 0; // where the hem lies
  let hem = 0;
  let hidden = false;
  let hand = null; // a hand pulls the covers down again
  const off = new Spring(); // how far the hem is from where it belongs
  const late = new Spring(); // where the rest of the cloth still is
  let first = true;
  let raf = 0;
  let last = 0;
  let told = "";
  let lies = null;

  const go = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const plain = () => {
    canvas?.remove();
    over?.remove();
    canvas = over = cloth = null;
    alive = false;
    root.classList.remove("living");
    root.classList.add("plain");
  };
  const open = () => {
    canvas = document.createElement("canvas");
    over = document.createElement("canvas");
    try {
      cloth = openCloth(canvas);
    } catch {
      cloth = null;
    }
    if (!cloth) return plain();
    canvas.addEventListener("webglcontextlost", (e) => {
      if (e.target !== canvas) return;
      taken = true;
      plain();
      go();
      anew();
    });
    bed.append(canvas);
    front.append(over);
  };
  // A phone takes a page's graphics away when it needs them itself, mostly while the page is in the background. Then the still
  // picture lies in the cloth's place, and the cloth is made anew as soon as somebody is here.
  let taken = false;
  let chances = 4;
  const anew = () => {
    if (!taken || !chances || document.hidden) return;
    setTimeout(() => {
      if (cloth || !chances || document.hidden) return;
      chances--;
      open();
      again();
    }, 400);
  };
  const measure = () => {
    win.w = root.clientWidth;
    win.tall = bed.offsetHeight;
    win.dense = Math.max(1, Math.min(devicePixelRatio || 1, 2, Math.sqrt((win.w > 1000 ? 5.2e6 : 3.5e6) / (win.w * win.tall))));
    rest = front.offsetHeight - SEWN - GONE;
    for (const c of [canvas, over]) Object.assign(c?.style ?? {}, { width: `${win.w}px`, height: `${c === over ? front.offsetHeight : win.tall}px` });
  };

  /** Five places can be warm at once: the chosen words first, then the newest of the finger's. */
  const touch = new Float32Array(20);
  const warm = new Float32Array(5);
  const places = () => {
    let n = 0;
    warm.fill(0);
    for (const l of lights) {
      if (l.on.x < 0.004 || !l.el) continue;
      const b = l.el.getBoundingClientRect();
      const y = b.top + b.height / 2;
      if (y < hem || y > win.tall + 80) continue;
      touch.set([b.left + b.width * 0.3, y, b.left + b.width * 0.72, y], n * 4);
      warm[n++] = l.on.x;
    }
    for (let i = 5; i-- && n < 5; ) {
      if (!finger.warm[i]) continue;
      touch.set(finger.touch.subarray(i * 4, i * 4 + 4), n * 4);
      warm[n++] = finger.warm[i];
    }
  };
  /** The thing lies where its words stand, and goes with them; before it would come out over the hem its light is out. */
  const lying = () => {
    if (!thing || thing.on.x < 0.004) return NOTHING;
    const b = thing.el.getBoundingClientRect();
    const [x, y, round] = [b.width / 2, b.height / 2, thing.round];
    const cy = b.top + y;
    const on = thing.on.x * ease((cy - y * 0.4 - hem - 20) / 90);
    if (on < 0.004) return NOTHING;
    return {
      thing: [b.left + x, cy, Math.cos(thing.turn), Math.sin(thing.turn)],
      body: [x, y, round, 9 * (Math.min(x, y) / 118)],
      lift: on,
      lamp: [...thing.lamp(x, y), 0.92 * on],
      foot: [...thing.foot(x, y), 0.62 * on],
    };
  };

  const frame = (now) => {
    raf = 0;
    if (document.hidden) return void (last = 0);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    const still = first || calm.matches;
    const base = hidden ? OUT : rest;
    let busy = false;
    if (hand) {
      off.x = hand.y - base;
      off.v = hand.v;
      busy = true;
    } else if (still) off.x = off.v = 0;
    else if (off.step(0, HAND, dt)) busy = true;
    hem = base + off.x;
    if (still) late.x = hem;
    else if (late.step(hem, FOLDS, dt)) busy = true;
    if (finger.step(dt)) busy = true;
    for (const l of thing ? [...lights, thing] : lights) {
      if (still) l.on.x = l.to;
      else if (l.on.step(l.to, LIGHT, dt)) busy = true;
    }
    first = false;

    if (cloth) {
      let there = false;
      try {
        there = cloth.ready();
      } catch {
        plain();
      }
      if (there) {
        cloth.size(win.w, win.tall, win.dense, ...falls(win.w));
        places();
        const what = lying();
        const words = what === NOTHING ? hem + SEWN + 4 : thing.words();
        const state = { ...what, hem, lag: soft(late.x - hem), plain: contrast.matches ? 1 : CALM.plain, night: CALM.night, burn: words, fade: what === NOTHING ? 30 : thing.fade, touch, warm };
        const key = JSON.stringify(Object.values(state).flatMap((v) => (typeof v === "number" ? [v] : [...v])).map((v) => Math.round(v * 300)));
        if (key !== told) {
          told = key;
          lies = state;
          if (what !== NOTHING) cloth.thing(what.body[0], what.body[1], what.body[2], 42 * (Math.min(what.body[0], what.body[1]) / 118));
          else if (!alive) cloth.thing(20, 20, 6, 1);
          cloth.draw(state);
          // once more, over the words: the hem and what is under its seam
          const high = Math.round(front.offsetHeight * win.dense);
          if (over.width !== canvas.width || over.height !== high) Object.assign(over, { width: canvas.width, height: high });
          const x = over.getContext("2d");
          x.globalCompositeOperation = "copy";
          x.drawImage(canvas, 0, 0, canvas.width, high, 0, 0, canvas.width, high);
          if (!alive) {
            alive = true;
            canvas.classList.add("up");
            over.classList.add("up");
            setTimeout(() => {
              if (!alive) return;
              root.classList.add("living");
              root.classList.remove("plain");
            }, 700);
          }
        }
      } else if (cloth) busy = true;
    }
    if (!cloth) for (const el of stills) el.style.transform = hem === rest ? "" : `translate3d(0,${(hem - rest).toFixed(1)}px,0)`;
    api.onHem?.();
    if (busy) go();
    else last = 0;
  };

  // ---- hands -----------------------------------------------------------------------------------------------------------
  // the blush: where a finger lies on the cloth, and where a pointer goes over it. One that rests is reading: it goes out.
  let rests = 0;
  const leave = () => {
    finger.leave();
    go();
  };
  const feel = (x, y) => {
    if (calm.matches) return;
    if (y > hem + 6) finger.at(x, y);
    else finger.leave();
    go();
  };
  addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      feel(e.clientX, e.clientY);
      clearTimeout(rests);
      rests = setTimeout(leave, 900);
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", leave);
  for (const kind of ["touchstart", "touchmove"]) addEventListener(kind, (e) => feel(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  for (const kind of ["touchend", "touchcancel"]) addEventListener(kind, leave, { passive: true });

  // the covers are over everything: a pull brings the page back, and so does a wheel
  const silk = document.createElement("div");
  silk.className = "silk";
  front.after(silk);
  let held = null;
  silk.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    // where a second finger comes the first one has let go
    if (held) return void ((held = hand = null), go());
    held = { y: e.clientY, far: 0, v: 0, moves: [[performance.now(), e.clientY]] };
    silk.setPointerCapture(e.pointerId);
  });
  silk.addEventListener("pointermove", (e) => {
    if (!held) return;
    const now = performance.now();
    held.moves.push([now, e.clientY]);
    while (held.moves.length > 2 && now - held.moves[0][0] > 90) held.moves.shift();
    held.v = now > held.moves[0][0] ? ((e.clientY - held.moves[0][1]) / (now - held.moves[0][0])) * 1000 : 0;
    held.far = Math.max(0, e.clientY - held.y);
    const y = OUT + held.far + Math.min(64, held.far * 0.6);
    // further than to its place the hem does not go: it only gives a little
    hand = { y: y > rest ? rest + 22 * (1 - Math.exp((rest - y) / 90)) : y, v: held.v };
    go();
  });
  for (const kind of ["pointerup", "pointercancel"])
    silk.addEventListener(kind, () => {
      const g = held;
      held = hand = null;
      // a hand that lay still before it let go throws nothing
      const v = g && performance.now() - g.moves[g.moves.length - 1][0] < 90 ? g.v : 0;
      if (g && kind === "pointerup" && (g.far > innerHeight * 0.14 || v > 500)) pulled();
      go();
    });
  let wheeled = 0;
  silk.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      wheeled = e.deltaY > 0 ? wheeled + e.deltaY : 0;
      if (wheeled <= 160) return;
      wheeled = 0;
      pulled();
    },
    { passive: false },
  );

  // ---- the page --------------------------------------------------------------------------------------------------------
  const again = () => {
    measure();
    told = "";
    if (!hidden && !hand) first = true;
    go();
  };
  let fits = 0;
  new ResizeObserver(() => {
    const was = `${win.w} ${win.tall} ${rest}`;
    if (was === `${root.clientWidth} ${bed.offsetHeight} ${front.offsetHeight - SEWN - GONE}`) return;
    clearTimeout(fits);
    fits = setTimeout(again, alive ? 90 : 0);
  }).observe(bed);
  calm.addEventListener?.("change", again);
  contrast.addEventListener?.("change", again);
  document.addEventListener("visibilitychange", () => {
    anew();
    go();
  });
  addEventListener("scroll", () => (thing || lights.some((l) => l.to)) && go(), { passive: true });

  const api = {
    onHem: null,
    /** The covers go over the whole page, or come back to their place. */
    cover(on) {
      off.x += on ? rest - OUT : OUT - rest;
      hidden = on;
      finger.leave();
      go();
    },
    /** A light under the cloth, where the chosen words stand. `to(null)`: it goes out. */
    light() {
      const l = { el: null, on: new Spring(), to: 0 };
      lights.push(l);
      return {
        to(el) {
          if (el && el !== l.el) {
            l.el = el;
            l.on.x *= 0.2;
          }
          l.to = el ? 1 : 0;
          go();
        },
      };
    },
    /** Something lies under the cloth behind `el`, and shines: { el, round, turn, lamp, foot, words, fade }. */
    under(what) {
      thing = { ...what, on: new Spring(), to: 0 };
      return {
        shine(on) {
          thing.to = on ? 1 : 0;
          go();
        },
      };
    },
    /** The rows of the window in which the sky is seen. */
    sky: () => (hem < 4 ? null : [0, clamp(hem + 44, 0, win.tall)]),
    go,
    lies: () => lies,
  };
  if (import.meta.env?.DEV)
    /** The cloth from 30 points over its edge down, with nothing under it: scripts/stills.mjs keeps it as the first picture. */
    api.picture = (type, quality, { dense, tall }) => {
      cloth.size(win.w, tall, dense, ...falls(win.w));
      cloth.draw({ ...lies, ...NOTHING, lag: 0, touch: new Float32Array(20), warm: new Float32Array(5) });
      const c = document.createElement("canvas");
      const top = Math.round((rest - 30) * dense);
      Object.assign(c, { width: canvas.width, height: canvas.height - top });
      const x = c.getContext("2d");
      x.drawImage(canvas, 0, -top);
      const end = x.createLinearGradient(0, c.height - 26 * dense, 0, c.height);
      end.addColorStop(0, "#0000");
      end.addColorStop(1, "#000");
      x.globalCompositeOperation = "destination-out";
      x.fillStyle = end;
      x.fillRect(0, c.height - 26 * dense, c.width, 26 * dense);
      return c.toDataURL(type, quality);
    };
  open();
  again();
  return api;
}
