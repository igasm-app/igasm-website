// THE STAGE: where every light stands, when it rests and how it travels. The words are ordinary HTML; each light has a
// place in it (an element with data-a) in every scene, and scrolling carries it from one to the next, so the page is one
// take with no cut and nothing has to be pinned on a phone.
//
// Three rules keep it honest and cool:
// - the canvas lies IN the page, not over the screen: between two of our frames the browser scrolls it together with the
//   words, so a light never slips off its number;
// - it is drawn again only while something changes (scroll, touch, an arrival) and never while the tab is hidden;
// - Still and Reduce Motion are not a lesser page: every scene stands finished, each light in its place, and no light
//   travels.
import { CYCLE, TODAY, nightsFor, strengthOf, yearOf } from "../lib/example.js";
import * as visit from "../lib/store.js";
import { SAMPLES, livedUntil, phaseHue, ringRow, yearRows } from "./data.js";
import { openLight } from "./gl.js";

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mix = (a, b, t) => a + (b - a) * t;
const ez = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const part = (x, a, b) => clamp((x - a) / (b - a));
/** Leaves softly, arrives softly, quick in between. */
const travel = (x) => {
  const t = clamp(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const settle = (x) => 1 - Math.pow(1 - clamp(x), 4);
const nearestTurn = (from, to) => from + ((((to - from) % 1) + 1.5) % 1) - 0.5;

export const YOU = 0.45; // amber: the visitor
export const SAM = 0.05; // rose: someone else
const REST = 0.34; // the visitor's light before they have said how it was
const BACK = 66; // where the furthest month of the year lies, below the top of its picture
/** Where a day of the month stands along the year's horizons (the first and the last keep clear of the screen's edge). */
export const alongYear = (day) => 0.07 + 0.86 * ((day - 0.5) / 31);
/** Words a light may pass behind, but never shine through. (The dates, the numbers in the ring and the app's own screen
    belong to their lights and are not in this list.) */
const LINES = ".first, .about, .line, .go, .said, .small, .say, .then, .five label, .span, .by, .side, .mark, .tonight, .ask-who, .who h3, .who li, .who .plain, .app-date, .app-line, .app-ask, .app-five span, .foot a, .foot p";
function linesOf(el) {
  const range = document.createRange();
  range.selectNodeContents(el);
  const out = [];
  for (const b of el.matches(".line, .go") ? [el.getBoundingClientRect()] : range.getClientRects()) {
    if (b.width < 2 || b.height < 2) continue;
    const air = b.height * 0.14; // a serif's box is taller than its letters
    const last = out.at(-1);
    if (last && Math.abs(last.t - air - b.top) < b.height * 0.4) {
      last.l = Math.min(last.l, b.left);
      last.r = Math.max(last.r, b.right);
    } else out.push({ l: b.left, r: b.right, t: b.top + air, b: b.bottom - air });
  }
  return out;
}

/** No light can be drawn on this machine: the styles draw plain eclipses instead (page.css, "without the light"). */
function plain() {
  document.documentElement.classList.add("no-light");
  visit.set({ plain: true });
  window.dispatchEvent(new Event("resize"));
}

/** The finger's exact place on the ring while it is down (0..1 clockwise from the top), null otherwise. */
export const touch = { angle: null };

export function startStage(host, options = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "lights";
  host.append(canvas);
  const light = openLight(canvas);
  if (!light) {
    canvas.remove();
    plain();
    return null;
  }
  const calmMedia = matchMedia("(prefers-reduced-motion: reduce)");
  const clock = options.clock || (() => new Date());

  // ---------------------------------------------------------------- what is on the page
  let vw = 1;
  let vh = 1; // the tallest the screen gets (100lvh): it does not move when the browser's bars do
  let margin = 200;
  let tall = 1;
  let dpr = 1;
  let docH = 1;
  let place = {};
  let pinned = false;
  let night = null;
  let stageH = 0;
  let threads = [];
  let cells = [];
  let zones = [];
  let spoken = [];
  let built = "";

  const today = clock();
  const probe = document.createElement("i");
  probe.style.cssText = "position:absolute;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none";
  host.append(probe);

  function measure() {
    const sy = window.scrollY;
    vw = document.documentElement.clientWidth;
    vh = Math.max(probe.offsetHeight, window.innerHeight);
    docH = host.offsetHeight;
    margin = Math.round(Math.min(220, vh * 0.26));
    tall = Math.min(vh + margin * 2, docH);
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(8.4e6 / (vw * tall)));
    canvas.style.width = vw + "px";
    canvas.style.height = tall + "px";
    light.size(vw, tall, dpr);

    const box = (el) => {
      if (!el) return null;
      const b = el.getBoundingClientRect();
      if (!b.width && !b.height) return null;
      return { x: b.left + b.width / 2, y: b.top + sy + b.height / 2, w: b.width, h: b.height, l: b.left, t: b.top + sy, on: false };
    };
    const stage = document.querySelector(".stage");
    night = box(document.querySelector(".night"));
    const st = box(stage);
    stageH = st ? st.h : 0;
    pinned = !!stage && getComputedStyle(stage).position === "sticky";
    place = {};
    document.querySelectorAll("[data-a]").forEach((el) => {
      const b = box(el);
      if (!b) return;
      if (pinned && stage.contains(el)) {
        b.on = true; // it stands on the stage that stays: remember where on it
        b.y -= st.t;
        b.t -= st.t;
      }
      place[el.dataset.a] = b;
    });
    // the dot of the i, from the letter's own measurements (Instrument Serif: centre .163em across, .102em down)
    const mark = document.querySelector(".wordmark");
    if (mark) {
      const b = box(mark);
      const em = parseFloat(getComputedStyle(mark).fontSize);
      place.dot = { x: b.l + 0.163 * em, y: b.t + 0.102 * em, w: 0.102 * em, h: 0.102 * em, l: 0, t: 0, on: false };
    }
    // and the empty part of the opening, between its words: the first light is seen there on its way to the clock
    const above = box(document.querySelector(".first"));
    const below = box(document.querySelector(".about"));
    if (place.dot && place["a.low"] && above && below) place.air = { x: mix(place.dot.x, place["a.low"].x, vw >= 900 ? 0.7 : 0.5), y: (above.t + above.h + below.t) / 2 };
    threads = [...document.querySelectorAll("[data-thread]")].map((el) => ({ el, key: el.dataset.thread, on: pinned && stage.contains(el), top: st ? st.t : 0 }));
    for (const k in words) words[k].vw = 0; // the words may stand elsewhere now: each thread looks for its own again
    cells = [];
    const grid = document.querySelector('[data-a="grid"]');
    if (grid) grid.querySelectorAll("[data-ago]").forEach((el) => cells.push({ ago: +el.dataset.ago, ...box(el) }));
    dates.els = document.querySelectorAll(".grid, .month > .small");
    // every line of words on the page: light never runs across one
    zones = [];
    document.querySelectorAll(LINES).forEach((el) => {
      const on = pinned && stage.contains(el);
      const own = el.closest("[data-part-of]")?.dataset.partOf;
      for (const b of linesOf(el)) zones.push({ l: b.l, r: b.r, t: b.t + sy - (on ? st.t : 0), b: b.b + sy - (on ? st.t : 0), on, own });
    });
    // and into the month a light comes up at its own date, without crossing the others
    for (const c of cells) zones.push({ l: c.x - 13, r: c.x + 13, t: c.y - 11, b: c.y + 11, date: true });
    spoken = [];
    for (const [pick, kind] of [
      [".months > .span", "ring"],
      [".by-cycle, .find-cycle", "ring"],
      [".by-weekday, .find-weekday", "ring"],
      [".months > .small", "ring"],
      [".year > .span", "sky"],
      [".then-a-year", "sky"],
      [".mark.old", "sky"],
      [".tonight, .mark.new, .year > .small", "ground"],
    ]) {
      const say = { kind, words: [], was: null };
      document.querySelectorAll(pick).forEach((el) => {
        const b = box(el);
        if (b) say.words.push({ el, l: b.l, r: b.l + b.w, t: b.t, b: b.t + b.h });
      });
      if (say.words.length) spoken.push(say);
    }
    build();
    labels();
    painted = null;
    wake();
  }

  /** The two words of the year stand by their own lights, wherever the date puts them. */
  function labels() {
    const land = document.querySelector(".land");
    if (!land || !months.length) return;
    const u = alongYear(today.getDate());
    const amp = yearAmp();
    land.style.setProperty("--ago", `${(BACK - heightAt(months.length - 1, u) * amp * 0.62).toFixed(1)}px`);
    land.style.setProperty("--now", `${(heightAt(0, u) * amp).toFixed(1)}px`);
  }
  const yearAmp = () => Math.min(74, vw * 0.05 + 30);
  const heightAt = (k, u) => yearBytes.bytes[(k * yearBytes.width + Math.round(clamp(u) * (yearBytes.width - 1))) * 4] / 255;

  const stageTop = (sy) => (pinned ? clamp(sy, night.t, night.t + night.h - stageH) : 0);
  const P = (name, sy) => {
    const b = place[name];
    if (!b) return null;
    return b.on ? { ...b, y: b.y + stageTop(sy), t: b.t + stageTop(sy) } : b;
  };

  // ---------------------------------------------------------------- the example's data
  let nights = [];
  let months = [];
  let yearBytes = { width: 1, bytes: [0, 0, 0, 0] };
  const ringBytes = new Uint8Array(SAMPLES * 2 * 4).fill(255);
  const homeBytes = new Uint8Array(SAMPLES * 2 * 4).fill(255);

  function build() {
    const tonight = visit.get().kept || 4;
    const key = `${today.toDateString()}:${tonight}:${cells.length}`;
    if (key === built) return;
    built = key;
    nights = nightsFor(today, tonight).map((n, i, all) => {
      const s = strengthOf(n.rating);
      // by weekday: seven places round the rim, the four nights of each standing side by side
      const mates = all.filter((m) => m.weekday === n.weekday);
      const k = mates.indexOf(n) - (mates.length - 1) / 2;
      return { ...n, s, cycleAt: (n.day - 1) / CYCLE, weekAt: n.weekday / 7 + k * 0.021, wide: (0.3 + 0.3 * s) / CYCLE, hue: phaseHue(n.day), order: i / all.length };
    });
    const mine = nights.filter((n) => n.back === 0).map((n) => ({ at: n.cycleAt, s: n.s, wide: n.wide }));
    ringRow(homeBytes, mine, livedUntil(TODAY, CYCLE), (a) => phaseHue(a * CYCLE + 1));
    light.data("home", SAMPLES, 2, homeBytes, true);
    months = yearOf(today, tonight).map((m) => ({ ...m, nights: m.nights.map((n) => ({ at: alongYear(n.d), s: n.s, hue: phaseHue(((((TODAY - 1 - n.ago) % CYCLE) + CYCLE) % CYCLE) + 1) })) }));
    yearBytes = yearRows(months);
    light.data("year", yearBytes.width, yearBytes.height, yearBytes.bytes);
    ringKey = "";
  }

  // ---------------------------------------------------------------- things that take time
  const tweens = {};
  const value = (k, d = 0) => (tweens[k] ? tweens[k].v : d);
  function go(key, to, ms, curve = settle, wait = 0) {
    const t = tweens[key] || (tweens[key] = { v: 0, to: 0, on: false });
    if (t.to === to && (t.on || t.v === to)) return;
    if (calm() || !ms) {
      t.v = to;
      t.to = to;
      t.on = false;
    } else {
      t.from = t.v;
      t.to = to;
      t.ms = ms;
      t.curve = curve;
      t.at = performance.now() + wait;
      t.on = true;
    }
    wake();
  }
  function tick(now) {
    let busy = false;
    for (const k in tweens) {
      const t = tweens[k];
      if (!t.on) continue;
      const x = clamp((now - t.at) / t.ms);
      t.v = now < t.at ? t.from : mix(t.from, t.to, t.curve(x));
      if (x >= 1) t.on = false;
      else busy = true;
    }
    return busy;
  }
  const calm = () => calmMedia.matches || visit.get().still;

  // ---------------------------------------------------------------- scroll as time
  const E = {}; // how far each journey has come
  const LEAVES = 0.07; // the light has risen behind the dot of the i and lets go of it
  let oneLong = 0; // how far the page is pulled on the first journey
  const beadSpring = { at: (TODAY - 1) / CYCLE, v: 0 };
  let ringKey = "";

  function journeys(sy) {
    const y = (n) => P(n, sy)?.y ?? 0;
    const J = {};
    // the light rests while its place stands in the middle of the screen, and is on its way in between
    const rest = (at, from = 0.62, to = 0.32) => [at - vh * from, at - vh * to];
    const wide = vw >= 900;
    const a = pinned ? [night.t - vh * 0.1, night.t + night.h - stageH + vh * 0.02] : rest(y("a.low"), 0.62, 0.3);
    const b = place["b.low"] ? rest(y("b.low"), 0.62, 0.26) : a;
    const m = rest(y("grid"), 0.68, wide ? 0.4 : 0.36);
    const r = rest(y("ring"), wide ? 0.6 : 0.64, wide ? 0.3 : 0.12);
    // on a phone the year is already lying there when its first horizon comes into view
    const yr = rest(y("year"), wide ? 0.62 : 0.86, 0.36);
    const ph = rest(y("homeRing") || y("phone"), wide ? 0.6 : 0.66, 0.3);
    const sv = rest(y("servers"), 0.78, 0.4);
    const n = rest(y("n.low"), 0.86, -9);
    const run = (from, to) => part(sy, Math.min(from, to - 40), to);
    oneLong = Math.max(120, a[0]) - 4;
    J.one = part(sy, 4, 4 + oneLong);
    J.clock = place["b.low"] ? run(a[1], b[0]) : 0;
    J.month = run(b[1], m[0]);
    J.ring = run(m[1], r[0]);
    J.year = run(r[1], yr[0]);
    J.phone = run(yr[1], ph[0]);
    J.copy = run(Math.min(ph[1], sv[0] - vh * 0.25), sv[0]);
    // both lights stand in the last clock whenever it can be seen, however one came there
    J.now = run(Math.max(sv[1], ph[1]), Math.min(n[0], docH - window.innerHeight - 8));
    return J;
  }

  // ---------------------------------------------------------------- one frame
  let raf = 0;
  let last = 0;
  let hidden = document.hidden; // links are often opened behind the page one is reading
  let dirty = true;
  let painted = null;
  let paintedAt = 0;
  let frames = 0;
  const grainT = 3.1; // the grain holds still, like the picture it belongs to

  function wake() {
    dirty = true;
    if (!raf && !hidden) raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(50, now - (last || now));
    last = now;
    const sy = window.scrollY;
    let busy = tick(now);
    let moved = false;
    const goal = journeys(sy);
    for (const k in goal) {
      const was = E[k] ?? goal[k];
      if (goal[k] !== was || E[k] == null) moved = true;
      if (calm() || Math.abs(goal[k] - was) < 0.0006) E[k] = goal[k];
      else {
        // the lights have a little weight: they follow the finger, never lead it
        E[k] = was + (goal[k] - was) * (1 - Math.exp(-dt / 62));
        busy = true;
      }
    }
    if (react(sy, now, dt)) busy = true;
    // the canvas travels with the page by itself: it is drawn again only when a light changes, or when the page has been
    // pulled close to the canvas's own edge
    const near = painted && painted.fixed === isFixed(sy) && (painted.fixed || Math.abs(sy - margin - painted.top) < margin * 0.72 || painted.top === clamp(sy - margin, 0, Math.max(0, docH - tall)));
    if (busy || moved || dirty || light.waiting || !near || (leaving && sy !== paintedAt)) {
      dirty = false;
      leaving = false;
      paintedAt = sy;
      paint(sy);
      frames++;
    }
    if (busy || light.waiting) {
      if (!raf && !hidden) raf = requestAnimationFrame(frame);
    } else last = 0;
  }

  // ---------------------------------------------------------------- what the scenes do by themselves
  const seen = {};
  let ringSeen = 0;
  function react(sy, now, dt) {
    const s = visit.get();
    let busy = false;
    // a scene is laid down once, the first time it is looked at
    const once = (key, when, ms, wait = 0) => {
      if (when && !seen[key]) {
        seen[key] = true;
        go(key, 1, ms, ez, wait);
      }
    };
    once("grid", E.month > 0.55, 1000);
    once("wire", E.copy > 0.02 || (P("servers", sy) && P("servers", sy).y - sy < vh * 0.86), 1300, 120);

    // the big clock runs from 23:41 to 00:20 as the page is pulled up
    runClock(sy);

    // the ring sorts itself by weekday when it has been pulled up the screen, unless the visitor took it in hand; the
    // first sentence always gets its time to be read
    if (!s.chose && place.ring) {
      const at = (place.ring.y - sy) / vh;
      if (at > 0.86 || at < -0.4) ringSeen = 0;
      else if (!ringSeen) ringSeen = now;
      const want = at < (vw >= 900 ? 0.44 : 0.37) ? "weekday" : "cycle";
      if (want !== s.sort) {
        if (want === "weekday" && !calm() && now - ringSeen < 1700) busy = true;
        else visit.set({ sort: want, day: null });
      }
    }

    // the bead follows the finger exactly, and lets go with a spring
    const L = s.sort === "weekday" ? 7 : CYCLE;
    const home = s.sort === "weekday" ? ((today.getDay() + 6) % 7) / 7 : (TODAY - 1) / CYCLE;
    if (touch.angle != null) {
      beadSpring.at = nearestTurn(beadSpring.at, touch.angle);
      beadSpring.v = 0;
    } else {
      const want = nearestTurn(beadSpring.at, s.day == null ? home : (s.day - 1) / L);
      const d = want - beadSpring.at;
      if (calm()) beadSpring.at = want;
      else if (Math.abs(d) > 0.0004 || Math.abs(beadSpring.v) > 0.002) {
        const step = dt / 1000;
        const w = (2 * Math.PI) / 0.62;
        beadSpring.v += (w * w * d - 2 * 0.86 * w * beadSpring.v) * step;
        beadSpring.at += beadSpring.v * step;
        busy = true;
      } else beadSpring.at = want;
    }
    return busy;
  }

  const hands = { shown: "" };
  const write = (el, digits) => {
    if (el.firstChild) el.firstChild.nodeValue = digits;
    else el.textContent = digits;
  };
  function runClock(sy) {
    const from = 23 * 60 + 41;
    const span = 39;
    let q;
    let box;
    if (pinned) {
      const stretch = night.h - stageH;
      q = part(sy - night.t, stretch * 0.2, stretch * 0.62);
      box = "a";
      if (calm()) q = q < 0.5 ? 0 : 1;
      visit.set({ part: q >= 1 ? "b" : q > 0 ? "run" : "a" });
    } else {
      const b = P("b.low", sy);
      if (!b) return;
      q = part(sy, b.y - vh * 1.02, b.y - vh * 0.56);
      box = "b";
    }
    if (calm()) q = pinned && q < 0.5 ? 0 : 1;
    const m = (from + Math.round(q * span)) % 1440;
    const text = String(Math.floor(m / 60)).padStart(2, "0") + String(m % 60).padStart(2, "0");
    if (text + box === hands.shown) return;
    hands.shown = text + box;
    const face = document.querySelector(`[data-face="${box}"]`);
    if (!face) return;
    write(face.querySelector(".hh"), text.slice(0, 2));
    write(face.querySelector(".mm"), text.slice(2));
  }

  // ---------------------------------------------------------------- drawing
  const T = () => ({ uT: grainT, uA: 1 });

  /** Discs that stand close together: each keeps its own black, whatever its neighbours send over (drawn last). */
  let faces = [];
  function eclipse(e) {
    if (e.a <= 0.003 || e.R < 0.4) return;
    if (e.face) faces.push(e);
    const z = Math.sqrt(Math.min(e.R, 120) / 60);
    const reach = Math.max(30, (40 + 66 * e.s) * z * (0.8 + 2.4 * e.s));
    const hw = (e.hw || e.R) + reach;
    const hh = (e.hh || e.R) + reach;
    light.draw("eclipse", [e.x - hw, e.y - hh, hw * 2, hh * 2], {
      ...T(),
      uA: e.a,
      uC: [e.x, e.y],
      uH: [e.hw || e.R, e.hh || e.R],
      uR: e.R,
      uS: e.s,
      uHue: e.hue,
      uAt: e.at ?? 0.5,
      uCover: e.cover ?? 1,
      uRim: e.rim ?? 0.4,
      uRun: e.run || 0,
      uSeed: e.seed || 0,
      uFar: reach,
    });
  }

  function darken() {
    for (const e of faces) if (e.R > 6) light.draw("eclipse", [e.x - e.R, e.y - e.R, e.R * 2, e.R * 2], { ...T(), uA: e.a, uC: [e.x, e.y], uH: [e.R, e.R], uR: e.R, uFar: -1 });
    faces = [];
  }

  function thread(x0, y0, x1, y1, s, hue, floor, goAt = 0, soft = 1) {
    if (s <= 0.004) return;
    const pad = floor ? 40 : 30;
    const l = Math.min(x0, x1) - pad;
    const t = Math.min(y0, y1) - pad;
    light.draw("thread", [l, t, Math.abs(x1 - x0) + pad * 2, Math.abs(y1 - y0) + pad * 2], { ...T(), uP0: [x0, y0], uP1: [x1, y1], uS: s, uHue: hue, uFloor: floor ? 1 : 0, uGo: goAt, uSoft: soft });
  }

  const blend = (a, b, e, arc = 0) => {
    if (e <= 0) return a;
    if (e >= 1) return b;
    const m = travel(e);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const off = Math.sin(Math.PI * m) * arc;
    const out = { ...b };
    out.x = a.x + dx * m - (dy / len) * off;
    out.y = a.y + dy * m + (dx / len) * off;
    for (const k of ["R", "s", "hue", "cover", "rim", "a"]) out[k] = mix(a[k], b[k], m);
    out.at = mix(a.at, nearestTurn(a.at, b.at), m);
    out.run = b.run || 0;
    return out;
  };

  /** From one place to another by way of a third, in one line. It leaves and lands at rest; in between it keeps its place on
      the screen while the words go by: `pace` is how far the page is pulled while e goes from 0 to 1. */
  const VIA = 0.3;
  function through(a, mid, b, e, pace) {
    if (!mid) return blend(a, b, e);
    if (e <= 0) return a;
    if (e >= 1) return b;
    const out = { ...b };
    const line = (p, m, q, slope) => {
      if (e < VIA) {
        const u = e / VIA;
        return mix(p, m, u * u * (3 - 2 * u)) + slope * VIA * (u * u * u - u * u);
      }
      const u = (e - VIA) / (1 - VIA);
      return mix(m, q, u * u * (3 - 2 * u)) + slope * (1 - VIA) * (u * u * u - 2 * u * u + u);
    };
    out.x = line(a.x, mid.x, b.x, b.x - a.x);
    out.y = line(a.y, mid.y, b.y, pace);
    out.R = mix(a.R, b.R, ez(part(e, 0, 0.5)));
    for (const k of ["s", "hue", "cover", "rim", "a", "at"]) out[k] = mix(a[k], b[k], ez(e));
    return out;
  }

  const isFixed = (sy) => pinned && sy > night.t && sy < night.t + night.h - stageH;

  // ---- words win: a light goes out while it passes behind a line, and comes back on the other side
  let inView = [];
  function see(sy, top) {
    const up = stageTop(sy);
    const s = visit.get();
    inView = [];
    for (const z of zones) {
      if (z.on && z.own && z.own !== s.part) continue; // the half of the night that is not on stage
      if (z.date && !(E.month > 0 && E.month < 1)) continue;
      const t = z.t + (z.on ? up : 0);
      const b = z.b + (z.on ? up : 0);
      if (b > top - 60 && t < top + tall + 60) inView.push([z.l, t, z.r, b]);
    }
  }
  function clear(x, y, R) {
    let d = 1e4;
    for (const [l, t, r, b] of inView) {
      const dx = Math.max(l - x, 0, x - r);
      const dy = Math.max(t - y, 0, y - b);
      if (dx < d && dy < d) d = Math.min(d, Math.hypot(dx, dy));
    }
    return ez(part(d - R, 6, 60));
  }
  /** The great ring, on its way to becoming the ground, never crosses a sentence: the ones it has reached step back, and
      the year's own words come once its rim has gone by. */
  function speak(arc, g, still) {
    // the light reaches further out from a larger ring: the words are gone before it gets to them
    const from = 60 + 0.3 * Math.min(arc.R, 300);
    for (const say of spoken) {
      let o = 1;
      if (!still && say.kind === "ground") o = ez(part(g, 0.84, 0.97));
      else if (!still)
        for (const w of say.words) {
          const dx = Math.max(w.l - arc.x, 0, arc.x - w.r);
          const dy = Math.max(w.t - arc.y, 0, arc.y - w.b);
          const far = Math.hypot(dx, dy) - arc.R;
          if (say.kind === "ring") o = Math.min(o, g <= 0 ? 1 : ez(part(far, from * 0.45, from)));
          else o = g >= 1 ? 1 : g <= 0 || (w.t + w.b) / 2 > arc.y ? 0 : ez(part(far, from * 0.3, from * 0.8));
        }
      o = Math.round(o * 50) / 50;
      if (o === say.was) continue;
      say.was = o;
      for (const { el } of say.words) {
        el.style.opacity = o === 1 ? "" : o;
        el.style.pointerEvents = o < 0.5 ? "none" : "";
      }
    }
  }

  /** The dates go quiet when their nights set off for the ring, so no light crosses a number on its way. */
  const dates = { els: [], was: 1 };
  function leave(o) {
    o = Math.round(o * 50) / 50;
    if (o === dates.was) return;
    dates.was = o;
    for (const el of dates.els) el.style.opacity = o === 1 ? "" : o;
  }

  function paint(sy) {
    if (E.one == null) return; // nobody has looked yet: the first frame measures the journeys, then it paints
    const s = visit.get();
    const still = calm();
    // where the canvas lies: in the page, except while the stage stays put, when it stays with it
    const fixed = isFixed(sy);
    let top;
    if (fixed) {
      top = sy - margin;
      canvas.style.position = "fixed";
      canvas.style.transform = `translate3d(0,${-margin}px,0)`;
    } else {
      top = Math.round(clamp(sy - margin, 0, Math.max(0, docH - tall)) * dpr) / dpr;
      canvas.style.position = "absolute";
      canvas.style.transform = `translate3d(0,${top}px,0)`;
    }
    painted = { top, fixed };
    light.begin(0, top);
    if (s.hidden) return;
    see(sy, top);

    const e = still ? null : E;
    const near = (b, more = 0) => b && b.y + b.h / 2 + more > top && b.y - b.h / 2 - more < top + tall;

    // ---- the places of the two lights
    const lit = s.raised > 0 ? REST + (1 - REST) * s.raised : s.kept ? strengthOf(s.kept) : 0;
    const keptNow = value("kept");
    const own = s.raised > 0 ? lit : mix(REST, lit || REST, s.kept ? Math.max(keptNow, 0.001) : 0);
    const cover = s.raised > 0 ? mix(0.62, 1, s.raised) : s.kept ? mix(0.62, 1, keptNow) : 0.62;
    const dot = place.dot;
    const aLow = P("a.low", sy);
    const aUp = P("a.up", sy);
    const bLow = P("b.low", sy);
    const bUp = P("b.up", sy);
    const ring = P("ring", sy);
    const yr = P("year", sy);
    const home = P("homeRing", sy);
    const serv = P("servers", sy);
    const nLow = P("n.low", sy);
    const nUp = P("n.up", sy);
    const cell = (ago) => cells.find((c) => c.ago === ago);
    const cellToday = cell(0);
    const other = nights.filter((n) => n.back === 0 && n.ago > 0).at(-1) || nights[0];
    const cellOther = other && cell(other.ago);
    const L = (p, o) => ({ x: p.x, y: p.y, R: p.w / 2, s: 0.6, hue: YOU, at: 0.5, cover: 1, rim: 0.4, a: 1, ...o });

    const sorted = value("sort");
    const nightAt = (n) => n.cycleAt + (nearestTurn(n.cycleAt, n.weekAt) - n.cycleAt) * ez(part(sorted, n.order * 0.34, 0.66 + n.order * 0.34));

    // ---- the year, and the ring that opens into it
    const g = still ? 0 : e.year; // the ring grows until its rim is a horizon
    const tonightU = alongYear(today.getDate());
    const sunX = tonightU * vw;
    const front = yr ? yr.t + yr.h - 20 : 0;
    if (ring) speak(arcAt(ring, g, front, sunX), g, still);
    if (ring) ringPicture(ring, g, front, sunX, top, still, s);
    if (yr && near(yr, 200) && (still || g > 0.4)) {
      const draw = still ? 1 : part(g, 0.52, 1);
      const arc = arcAt(ring, g, front, sunX);
      light.draw(
        "year",
        [0, yr.t - 90, vw, yr.h + 90 + 190],
        {
          ...T(),
          uA: still ? 1 : ez(part(g, 0.5, 0.72)),
          uN: months.length,
          uSpan: [0, yr.t + BACK, vw, yr.h - BACK],
          uPitch: yr.h / 13,
          uAmp: yearAmp(),
          uDraw: draw * 1.02,
          uArc: [arc.x, arc.y, arc.R],
          uFlat: still ? 1 : ez(part(g, 0.62, 1)),
          uSun0: [0, tonightU, 1, still ? 1 : ez(part(g, 0.7, 0.9)) * (1 - ez(part(e.phone, 0, 0.12)))],
          uSun1: [months.length - 1, tonightU, mix(0.62, 0.86, value("note")), (still ? 1 : ez(part(g, 0.86, 1)) * (1 - ez(part(e.phone, 0.02, 0.14)))) * mix(0.8, 1.25, value("note"))],
          uTop: yr.t - 90,
        },
        "year",
      );
    }

    leave(still ? 1 : 1 - ez(part(e.ring, 0.01, 0.17)));

    // ---- the month: the period as one thread, each kept night an eclipse round its date
    if (cells.length && near(P("grid", sy), 260)) {
      const laid = still ? 1 : value("grid");
      const gone = still ? 0 : ez(part(e.ring, 0.05, 0.4));
      const rows = {};
      for (const c of cells) if (c.ago >= TODAY - 5 && c.ago <= TODAY - 1) (rows[Math.round(c.y)] ||= []).push(c);
      for (const k in rows) {
        const r = rows[k];
        const x0 = r[0].l + r[0].w * 0.12;
        const x1 = r.at(-1).l + r.at(-1).w * 0.88;
        thread(x0, r[0].y + r[0].h * 0.44, mix(x0, x1, ez(part(laid, 0.1, 0.7))), r[0].y + r[0].h * 0.44, 0.85 * (1 - gone) * ez(laid * 3), 0.02, true, 0, 16);
      }
      const radius = Math.min(cells[0].w * 0.36, cells[0].h * 0.34, 34);
      for (const n of nights) {
        const c = cell(n.ago);
        if (!c || n.ago === 0 || n === other) continue;
        const up = ez(part(laid, n.order * 0.6, n.order * 0.6 + 0.4));
        const from = L(c, { R: radius, s: n.s * 0.92, hue: n.hue, at: 0.42 + ((n.day * 7) % 5) * 0.03, cover: 0.5 + 0.5 * n.s, rim: 0.3, a: up, face: true });
        eclipse(still ? from : behind(journeyToRim(from, n, ring, nightAt, e.ring, n.order), e.ring));
      }
    }

    // ---- the page's drawing of who can see it
    who(sy, near, still, s, home, serv);

    // ---- the two lights themselves
    if (still) {
      const pulse = 1;
      const pairAt = (low, up, opened) => {
        if (low) eclipse(L(low, { s: opened ? 0.78 : s.kept ? strengthOf(s.kept) : 0.66, cover: 1 }));
        if (up) eclipse(L(up, { s: opened ? 0.72 : 0, hue: SAM, cover: opened ? 1 : 0, rim: opened ? 0.4 : 0.7 }));
      };
      pairAt(aLow, aUp, pinned && s.part === "b");
      if (bLow) pairAt(bLow, bUp, true);
      const radius = cells.length ? Math.min(cells[0].w * 0.36, cells[0].h * 0.34, 34) : 0;
      if (cellToday) eclipse(L(cellToday, { R: radius, s: strengthOf(s.kept || 4), hue: 0.62, face: true }));
      if (cellOther) eclipse(L(cellOther, { R: radius, s: other.s, hue: other.hue, face: true }));
      if (nLow) eclipse(L(nLow, { s: 0.8 * pulse }));
      if (nUp) eclipse(L(nUp, { s: 0.74, hue: SAM }));
    } else {
      twoLights({ e, s, dot, aLow, aUp, bLow, bUp, cellToday, cellOther, other, own, cover, nightAt, ring, yr, home, serv, nLow, nUp, front, tonightU, L });
    }

    darken();

    // ---- light under a word: the mark of a choice
    for (const t of threads) underWord(t, sy);
  }

  /** On its way (never at rest) a light goes out behind a line of words. */
  const behind = (light, leg) => {
    const m = Math.min(1, Math.min(leg, 1 - leg) * 14);
    return m > 0 ? { ...light, a: light.a * mix(1, clear(light.x, light.y, light.R), m) } : light;
  };

  /** A night on its way from its date to its place on the rim: it curls in round the ring, the short way. */
  function journeyToRim(from, n, ring, nightAt, e, order) {
    if (!ring || e <= 0) return from;
    const x = part(e, 0.04 + order * 0.2, 0.7 + order * 0.24);
    const m = travel(x);
    const to = nightAt(n);
    const r0 = Math.hypot(from.x - ring.x, from.y - ring.y);
    const t0 = Math.atan2(from.x - ring.x, -(from.y - ring.y)) / (Math.PI * 2);
    const t1 = nearestTurn(t0, to);
    const r = mix(r0, ring.w / 2, m);
    const t = mix(t0, t1, Math.pow(m, 1.5)) * Math.PI * 2;
    return { ...from, x: ring.x + Math.sin(t) * r, y: ring.y - Math.cos(t) * r, R: mix(from.R, 3, ez(part(x, 0.3, 1))), rim: mix(from.rim, 0, m), a: from.a * (1 - ez(part(x, 0.86, 1))) };
  }

  /** The ring's own circle on its way to becoming the ground. */
  function arcAt(ring, g, front, sunX) {
    if (!ring) return { x: vw / 2, y: 1e6, R: 1e6 };
    const m = travel(part(g, 0, 0.84));
    const R0 = ring.w / 2;
    const R1 = Math.max(vw * 1.9, 2200);
    const R = R0 * Math.pow(R1 / R0, m);
    const topY = mix(ring.y - R0, front - 26, Math.pow(m, 1.15));
    return { x: mix(ring.x, vw * 0.5, m), y: topY + R, R, m, sunX };
  }

  function ringPicture(ring, g, front, sunX, top, still, s) {
    const come = still ? 1 : E.ring;
    if (come <= 0.2) return;
    const a = still ? 1 : 1 - ez(part(g, 0.72, 0.92));
    if (a <= 0) return;
    const arc = arcAt(ring, g, front, sunX);
    if (arc.y + arc.R < top - 200 || arc.y - arc.R - 260 > top + tall) return;
    const sorted = value("sort");
    // the light each night has brought, laid on the rim
    const key = [sorted.toFixed(4), come.toFixed(4), built].join();
    if (key !== ringKey) {
      ringKey = key;
      const grid = new Set(cells.map((c) => c.ago));
      const flares = nights.map((n) => {
        const q = ez(part(sorted, n.order * 0.34, 0.66 + n.order * 0.34));
        const on = still ? 1 : grid.has(n.ago) ? ez(part(come, 0.04 + n.order * 0.2 + (0.66 + n.order * 0.04) * 0.86, 0.04 + n.order * 0.2 + 0.72 + n.order * 0.04)) : ez(part(come, 0.6 + n.order * 0.25, 0.86 + n.order * 0.14));
        return { at: n.cycleAt + (nearestTurn(n.cycleAt, n.weekAt) - n.cycleAt) * q, s: mix(n.s, 0.62 + 0.1 * n.s, q) * on, wide: mix(n.wide, 0.02, q) };
      });
      const plain = 0.42;
      ringRow(ringBytes, flares, () => 1, (x) => mix(phaseHue(x * CYCLE + 1), plain, sorted));
      light.data("ring", SAMPLES, 2, ringBytes, true);
    }
    const reach = Math.min(340, 60 + arc.R * 1.1);
    const hw = arc.R + reach;
    const l = Math.max(-20, arc.x - hw);
    const r = Math.min(vw + 20, arc.x + hw);
    const t0 = arc.y - hw;
    const h = Math.min(hw * 2, reach + 420 + (arc.R < 700 ? arc.R * 2 : 0));
    // today's light turns to the top while the ring opens, and stands where the date stands on the horizon
    const spinTo = Math.asin(clamp((sunX - arc.x) / arc.R, -0.98, 0.98)) / (Math.PI * 2);
    const bead = beadSpring.at;
    const spin = g > 0 ? mix(0, spinTo - ((((bead % 1) + 1) % 1) - 0), travel(part(g, 0.02, 0.8))) : 0;
    const L = s.sort === "weekday" ? 7 : CYCLE;
    const home = s.sort === "weekday" ? ((today.getDay() + 6) % 7) / 7 : (TODAY - 1) / CYCLE;
    const small = clamp(ring.w / 260, 0.62, 1.5);
    light.draw(
      "ring",
      [l, t0, r - l, h],
      {
        ...T(),
        uA: a,
        uC: [arc.x, arc.y],
        uR: arc.R,
        uL: L,
        uToday: home,
        uBead: bead,
        uBeadOn: still ? 1 : ez(part(come, 0.9, 1)),
        uGhost: Math.abs(nearestTurn(bead, home) - bead) > 0.004 ? 1 : 0,
        uScrub: value("scrub"),
        uDraw: 1,
        uOpen: still ? 1 : ez(part(come, 0.34, 0.86)),
        uSwell: value("swell"),
        uSpin: spin,
        uDeep: g > 0.26 ? mix(arc.R * 2.9, 230, ez(part(g, 0.26, 0.66))) : 1e5,
        uZ: small,
        uFar: reach,
      },
      "ring",
    );
  }

  function who(sy, near, still, s, home, serv) {
    const phone = P("phone", sy);
    const wire = still ? 1 : value("wire");
    const drawHome = (at, R, on, glow) =>
      light.draw(
        "ring",
        [at.x - R - 150 * glow, at.y - R - 150 * glow, (R + 150 * glow) * 2, (R + 150 * glow) * 2],
        { ...T(), uA: on, uC: [at.x, at.y], uR: R, uL: CYCLE, uToday: (TODAY - 1) / CYCLE, uBead: (TODAY - 1) / CYCLE, uBeadOn: 1, uGhost: 0, uScrub: 0, uDraw: 1, uOpen: 1, uSwell: 0, uSpin: 0, uDeep: 1e5, uZ: clamp(R / 122, 0.42, 1), uFar: 150 * glow },
        "home",
      );
    if (phone && near(phone, 160)) {
      // on a phone the app fills the screen it is on; anywhere else it is a phone, with light behind it
      if (phone.w < vw - 8) eclipse({ x: phone.x, y: phone.y, R: phone.w * 0.137, hw: phone.w / 2, hh: phone.h / 2, s: 0.34, hue: 0.4, at: 0.06, cover: 0.34, rim: 0.55, a: 1, seed: 2 });
      if (home) drawHome(home, home.w / 2, still ? 1 : ez(part(E.phone, 0.7, 1)), clamp(home.w / 244, 0.5, 1));
    }
    if (serv && near(serv, 260)) {
      const went = ez(part(wire, 0, 0.62));
      if (phone) {
        const beside = phone.x + phone.w / 2 < serv.x - serv.w / 2;
        const x0 = beside ? phone.x + phone.w / 2 + 3 : serv.x;
        const y0 = beside ? serv.y : phone.y + phone.h / 2 + 4;
        const x1 = beside ? serv.x - serv.w / 2 - 3 : serv.x;
        const y1 = beside ? serv.y : serv.y - serv.w / 2 - 3;
        thread(x0, y0, mix(x0, x1, went), mix(y0, y1, went), 0.7 * ez(wire * 4), 0.45, false, 0, 22);
      }
      drawHome(serv, serv.w / 2, ez(part(wire, 0.5, 1)), clamp(serv.w / 244, 0.42, 1));
      eclipse({ x: serv.x, y: serv.y, R: serv.w / 2, s: 0, hue: 0.4, cover: 0, rim: 0.7, a: 1 - ez(part(wire, 0.5, 1)) });
    }
    for (const k of ["ads", "tools", "buyers"]) {
      const b = P(k, sy);
      if (b && near(b, 60)) eclipse({ x: b.x, y: b.y, R: b.w / 2, s: 0, hue: 0.3, cover: 0, rim: 1, a: 1 });
    }
  }

  function twoLights(o) {
    const { e, s, dot, aLow, aUp, bLow, bUp, cellToday, cellOther, other, own, cover, nightAt, ring, yr, home, serv, nLow, nUp, front, tonightU, L } = o;
    const wide = Math.min(vw * 0.1, 120);
    const beat = value("beat");
    // ---- you
    let you = null;
    if (dot && aLow) {
      // it starts exactly behind the dot of the i: first the light rises there, then it leaves
      const rise = ez(part(e.one, 0.004, LEAVES));
      const from = L(dot, { s: 0.5 * rise, cover: 0.9, rim: 0, a: ez(part(e.one, 0.004, 0.03)), at: 0.5 });
      const to = L(aLow, { s: own, cover, rim: 0.42, at: 0.5, run: value("run") });
      you = through(from, place.air, to, part(e.one, LEAVES, 1), oneLong * (1 - LEAVES));
    }
    const lowB = bLow || aLow;
    const upB = bUp || aUp;
    const both = value("both");
    const lateLow = { s: Math.max(own, 0.62), cover: 1, rim: 0.42 };
    if (bLow && you) you = blend(you, L(bLow, lateLow), e.clock, -wide * 0.7);
    // ---- someone else: a dark disc until it is their turn
    const theirs = bUp ? ez(part(e.clock, 0.7, 1)) : s.part === "b" ? value("theirs") : 0;
    let sam = null;
    if (aUp) sam = L(aUp, { s: 0, hue: SAM, cover: 0, rim: 0.7, a: ez(part(e.one, 0.62, 0.95)) });
    if (bUp && sam) sam = blend(sam, L(bUp, { s: 0.5 * theirs + 0.24 * both, hue: SAM, cover: theirs, rim: 0.6 }), e.clock, wide * 0.7);
    else if (sam && pinned) sam = L(aUp, { s: 0.5 * theirs + 0.24 * both, hue: SAM, cover: 0.2 + 0.8 * theirs, rim: mix(0.7, 0.4, theirs), a: sam.a });
    if (you && pinned && s.part !== "a") you = { ...you, s: mix(own, Math.max(own, 0.62) + 0.16 * both, theirs), cover: mix(cover, 1, theirs) };

    // ---- the two of them held together: they slide across each other and the light breaks out
    const held = value("held");
    const here = pinned ? s.part === "b" : e.clock >= 0.999;
    if (you && sam && held > 0.001 && here && e.month < 0.02) {
      const mx = (lowB.x + upB.x) / 2;
      const my = (lowB.y + upB.y) / 2;
      const grow = mix(1, Math.min(2.3, (vh * 0.13) / (lowB.w / 2)), ez(part(held, 0, 0.9)));
      const R = (lowB.w / 2) * grow;
      const gap0 = lowB.y - upB.y;
      const gap = mix(gap0, R * 1.12, travel(part(held, 0, 0.94)));
      const burst = value("burst");
      const p = Math.max(ez(part(held, 0.62, 1)) * 0.42, burst);
      const reach = Math.min(vw * 0.5, 760);
      const far = Math.max(190, R * 1.5);
      const span = Math.max(R + far, p > 0 ? reach + 40 : 0);
      light.draw("meet", [mx - span, my - gap / 2 - R - far, span * 2, gap + (R + far) * 2], { ...T(), uC0: [mx, my + gap / 2], uC1: [mx, my - gap / 2], uR: R, uS: [mix(you.s, 0.94, held), mix(sam.s, 0.86, held)], uHue: [YOU, SAM], uP: p, uReach: reach, uFar: Math.max(190, R * 1.5) });
      return;
    }

    // ---- into the month, the ring, the year
    const radius = cellToday ? Math.min(cellToday.w * 0.36, cellToday.h * 0.34, 34) : 17;
    if (you && cellToday) you = blend(you, L(cellToday, { R: radius, s: strengthOf(s.kept || 4), hue: 0.62, rim: 0.4 }), e.month, -wide);
    if (sam && cellOther) sam = blend(sam, L(cellOther, { R: radius, s: other.s, hue: other.hue, rim: 0.4 }), e.month, wide * 1.1);
    if (e.ring > 0 && ring && cellToday) {
      const mine = nights.find((n) => n.ago === 0);
      you = journeyToRim(L(cellToday, { R: radius, s: strengthOf(s.kept || 4), hue: 0.62, rim: 0.4 }), mine, ring, nightAt, e.ring, 0.7);
      if (cellOther) sam = journeyToRim(L(cellOther, { R: radius, s: other.s, hue: other.hue, rim: 0.4 }), other, ring, nightAt, e.ring, 0.62);
    }
    if (e.year > 0) {
      you = null;
      sam = null;
    }
    // ---- out of the year into the phone: two lights that were nights on a horizon
    const ringFoot = home && { x: home.x, y: home.y + home.w / 2, w: 6, h: 6 };
    if (e.phone > 0 && e.phone < 1 && yr && home) {
      const sun = { x: tonightU * vw, y: front - 30, w: 7, h: 7 };
      const old = { x: tonightU * vw, y: yr.t + BACK - 12, w: 5, h: 5 };
      const on = ez(part(e.phone, 0, 0.1));
      const midYou = blend(L(sun, { R: 3.5, s: 0.7, a: on }), L(ringFoot, { R: 3, s: 0.7, a: 1 - ez(part(e.phone, 0.9, 1)) }), e.phone, wide);
      const midSam = blend(L(old, { R: 2.6, s: 0.6, a: on, hue: SAM }), L(ringFoot, { R: 3, s: 0.6, hue: SAM, a: 1 - ez(part(e.phone, 0.86, 0.98)) }), e.phone, -wide);
      const swell = Math.sin(Math.PI * clamp(e.phone)) ** 0.7;
      you = { ...midYou, R: mix(midYou.R, 15, swell), rim: 0.3 };
      sam = { ...midSam, R: mix(midSam.R, 13, swell), rim: 0.3 };
    }
    // ---- and home: one light from the phone, one from its copy, back into the clock, where both stay lit
    if (e.now > 0 && nLow && nUp) {
      const from = ringFoot || nLow;
      const copy = serv ? { x: serv.x, y: serv.y + serv.w / 2, w: 6, h: 6 } : nUp;
      const out = ez(part(e.now, 0, 0.08));
      // it swells to a small eclipse while it is still in the light it comes out of: any smaller, its rim fills it and it
      // would travel as a dull dot
      const least = mix(2.2, 9, ez(part(travel(e.now), 0, 0.04)));
      const bud = (l) => ({ ...l, R: Math.max(l.R, least) });
      you = bud(blend(L(from, { R: 2.2, s: 0.7, a: out }), L(nLow, { s: 0.82 - 0.2 * beat, rim: 0.42, run: value("left") }), e.now, -wide));
      sam = bud(blend(L(copy, { R: 2.2, s: 0.7, a: out }), L(nUp, { s: 0.76 - 0.2 * beat, hue: SAM, rim: 0.42 }), e.now, wide));
    }
    const leg = [e.one, e.clock, e.month, e.ring, e.phone, e.now].find((v) => v > 0 && v < 1) ?? 0;
    const near = e.month > 0.5 && e.year <= 0;
    if (sam) eclipse(behind({ ...sam, seed: 5, face: near }, leg));
    if (you) eclipse(behind({ ...you, face: near }, leg));
  }

  // ---- light under a word
  const words = {};
  let leaving = false;
  function underWord(t, sy) {
    const el = t.el;
    const on = el.dataset.on || "";
    const w = words[t.key] || (words[t.key] = { on: "", x0: 0, x1: 0 });
    const target = on && el.isConnected ? el.querySelector(`[data-word="${on}"]`) || (el.dataset.word === on ? el : null) : null;
    if (target && (w.on !== on || w.vw !== vw)) {
      const b = target.getBoundingClientRect();
      const st = t.on ? stageTop(sy) : 0;
      const fresh = !w.on;
      w.fromX0 = fresh ? b.left + b.width * 0.3 : value(t.key + ".x0", b.left);
      w.fromX1 = fresh ? b.right - b.width * 0.3 : value(t.key + ".x1", b.right);
      tweens[t.key + ".x0"] = { v: w.fromX0, to: null, on: false };
      tweens[t.key + ".x1"] = { v: w.fromX1, to: null, on: false };
      go(t.key + ".x0", b.left, 260);
      go(t.key + ".x1", b.right, 260);
      w.y = b.bottom + sy - st - (+el.dataset.lift || 0);
      w.vw = vw;
      w.on = on;
    }
    go(t.key + ".on", target ? 1 : 0, target ? 200 : 160);
    if (!target) w.on = "";
    const k = value(t.key + ".on");
    if (k <= 0 || w.y == null) return;
    const y = w.y + (t.on ? stageTop(sy) : 0);
    // it leaves with its word at the top of the screen (parts/veil.js)
    const seenAt = y - sy;
    if (seenAt < 140 && seenAt > 0) leaving = true;
    const top = part(seenAt, 74, 118);
    if (top <= 0) return;
    const said = target && spoken.find((x) => x.words.some((q) => q.el.contains(target)));
    const fade = el.closest("[data-part-of]") ? partShown(el.closest("[data-part-of]").dataset.partOf) : (said?.was ?? 1);
    thread(value(t.key + ".x0"), y, value(t.key + ".x1"), y, 0.9 * k * fade * top, 0.42, true);
  }
  const partShown = (p) => (pinned ? value("part." + p) : 1);

  // ---------------------------------------------------------------- the visitor
  const stop = visit.listen((s) => {
    if (s.kept && s.kept !== listen.kept) {
      listen.kept = s.kept;
      go("kept", 1, 520);
      build();
      if (!calm()) {
        tweens.run = { v: 0, to: 0, on: false };
        go("run", 1.72, 1240, (x) => x);
      }
    }
    if (s.sent && !listen.sent) {
      listen.sent = true;
      if (!calm()) go("left", 1.72, 1500, (x) => x, 260); // a light left on goes once round its rim
    }
    if (s.part !== listen.part) {
      listen.part = s.part;
      go("theirs", s.part === "b" ? 1 : 0, s.part === "b" ? 700 : 260);
      go("part.a", s.part === "a" ? 1 : 0, 240);
      go("part.b", s.part === "b" ? 1 : 0, 240);
      if (s.part !== "b") go("held", 0, 200);
    }
    if (s.opened !== listen.opened) {
      listen.opened = s.opened;
      if (s.opened) {
        go("held", 1, 260);
        go("burst", 1, 620);
        go("both", 1, 900, settle, 500);
        // then they go back to their places, both open
        setTimeout(() => {
          go("burst", 0, 700, ez);
          go("held", 0, 900, travel);
        }, 1150);
      }
    }
    if (s.sort !== listen.sort) {
      listen.sort = s.sort;
      go("sort", s.sort === "weekday" ? 1 : 0, 1250, (x) => x);
    }
    if ((s.day != null) !== listen.touching) {
      listen.touching = s.day != null;
      go("scrub", listen.touching ? 1 : 0, 220);
    }
    if (s.note !== listen.note) {
      listen.note = s.note;
      go("note", s.note ? 1 : 0, 420);
    }
    if (s.still !== listen.still) {
      listen.still = s.still;
      requestAnimationFrame(measure);
    }
    wake();
  });
  const listen = { kept: 0, sent: false, part: "a", opened: false, sort: "cycle", touching: false, note: false, still: false };
  tweens["part.a"] = { v: 1, to: 1, on: false };

  // ---------------------------------------------------------------- when to look again
  const onScroll = () => wake();
  let sizing = 0;
  const onSize = () => {
    cancelAnimationFrame(sizing);
    sizing = requestAnimationFrame(measure);
  };
  let dark = false; // the graphics were taken away
  const onShow = () => {
    hidden = document.hidden || dark;
    if (hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    } else {
      wake();
      warmUp();
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onSize);
  document.addEventListener("visibilitychange", onShow);
  calmMedia.addEventListener("change", onSize);
  const watcher = new ResizeObserver(onSize);
  watcher.observe(host);
  let gone = 0;
  const lost = (ev) => {
    ev.preventDefault();
    dark = true;
    onShow();
    gone = setTimeout(giveUp, 4000);
  };
  /** It did not come back: every word stands again as it was written, and the styles draw the lights. */
  const giveUp = () => {
    leave(1);
    for (const say of spoken) for (const { el } of say.words) el.style.opacity = el.style.pointerEvents = "";
    for (const [k, h, m] of [["a", "23", "41"], ["b", "00", "20"]]) {
      const face = document.querySelector(`[data-face="${k}"]`);
      if (face) write(face.querySelector(".hh"), h), write(face.querySelector(".mm"), m);
    }
    options.lost?.();
    plain();
  };
  const back = () => {
    end();
    document.documentElement.classList.remove("no-light");
    visit.set({ plain: false });
    options.restart?.();
  };
  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    clearTimeout(gone);
    stop();
    cancelAnimationFrame(raf);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onSize);
    document.removeEventListener("visibilitychange", onShow);
    calmMedia.removeEventListener("change", onSize);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", back);
    watcher.disconnect();
    light.close();
    canvas.remove();
    probe.remove();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);
  measure();
  // every light is made ready while nobody is waiting for it, one at a time; behind another page it rests, and goes on
  // when this one is looked at again (onShow)
  const cold = ["eclipse", "thread", "ring", "year", "meet"];
  const later = window.requestIdleCallback || ((f) => setTimeout(f, 120));
  let warming = false;
  function warmUp(timeout = 1500) {
    if (warming || ended || hidden || !cold.length) return;
    warming = true;
    later(
      () => {
        warming = false;
        if (ended || hidden) return;
        if (light.warm(cold[0])) {
          cold.shift();
          paint(window.scrollY); // the empty draw touched the picture: put it back before anyone sees
        }
        warmUp(900);
      },
      { timeout },
    );
  }
  warmUp();

  return {
    wake,
    measure,
    /** For our own checks: how many frames were drawn. */
    frames: () => frames,
    go,
    value,
    calm,
    end,
  };
}
