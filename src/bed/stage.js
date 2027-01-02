// WHERE THE COVERS LIE. The page's own place (native scrolling, nothing of ours in its way) says how far they are down; a
// hand on the hem moves that place. This file reads the place, moves the phone and the hem, and has the cloth drawn again
// only when something in it has changed. Where the words stand is said by the styles (page.css) and only read here.
import { blush } from "./blush.js";
import { openCloth } from "./cloth.js";
import { films } from "./film.js";
import { Spring, clamp, ease, mix, pace } from "./motion.js";
import { get, listen, set } from "../lib/store.js";

const TILT = (-7 * Math.PI) / 180; // it was left there, nobody has laid it straight
const SEWN = 36; // from the edge to under its sewn hem: here words go out
const GONE = 28; // over so much
const OUT = -64; // the covers are over everything
const HAND = pace(0.42); // how the hem comes to rest
const FOLDS = pace(0.5); // and the folds behind it
const SLIP = { first: 3.4, then: [8, 15], down: 1.05, rests: 0.4, back: 1.15 };
/** How bright the foot of the phone is under the hem, for each page it shows. */
const FOOT = { look: 0.15, keep: 0.2, night: 0.1, when: 0.13 };

export function startStage() {
  const root = document.documentElement;
  const $ = (s, from = document) => from.querySelector(s);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const contrast = matchMedia("(prefers-contrast: more)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const phone = $(".phone");
  const body = $(".phone .body");
  const wakes = $(".wakes");
  const ember = $(".ember");
  const bed = $(".cloth");
  const laid = $(".cloth .laid");
  const show = films($(".glass"), { calm });
  /** The first picture of the page is the still of the cloth: everything else on the line waits for it. */
  let served = false;
  const serve = () => ((served = true), go());
  const warm = blush();

  // ---- the cloth -------------------------------------------------------------------------------------------------------
  let canvas = null;
  let cloth = null;
  let alive = false; // it has taken the still picture's place
  let over = false; // and covers it completely
  const plain = () => {
    canvas?.remove();
    canvas = cloth = null;
    alive = over = false;
    root.classList.add("plain");
    root.classList.remove("living");
  };
  const open = () => {
    canvas = document.createElement("canvas");
    Object.assign(canvas.style, { width: `${win.w}px`, height: `${win.tall}px` });
    bed.append(canvas);
    try {
      cloth = openCloth(canvas);
    } catch {
      cloth = null;
    }
    if (!cloth) return plain();
    drew = 0;
    canvas.addEventListener("webglcontextlost", (e) => {
      if (e.target !== canvas) return;
      taken = true;
      plain();
      go();
      anew();
    });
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
      go();
    }, 400);
  };

  // ---- the window and the places -----------------------------------------------------------------------------------------
  const win = { w: 0, h: 0, tall: 0, dense: 1 };
  let rests = []; // { name, y, hem, leaves, gone, el, words }
  let shutAt = 0;
  let head = 58; // from the hem to the first line on the cloth (page.css)
  const probe = (unit) => {
    const el = document.createElement("i");
    el.style.cssText = `position:fixed;top:0;left:0;visibility:hidden;height:${unit}`;
    document.body.append(el);
    const h = el.offsetHeight;
    el.remove();
    return h;
  };
  const most = () => {
    const cap = win.w > 1000 ? 5.2e6 : 3.5e6;
    return Math.max(1, Math.min(devicePixelRatio || 1, 3, Math.sqrt(cap / (win.w * win.tall))) * thrift);
  };
  // A phone that cannot draw so many dots sixty times a second gets fewer of them, once or twice. Where fewer dots are no
  // quicker, it is the browser that gives only thirty pictures (a phone saving power), and it gets all its dots back.
  let thrift = 1;
  let times = [];
  let before = 0;
  let judged = false;
  const watch = (ms) => {
    if (judged || ms > 250) return;
    times.push(ms);
    if (times.length < 26) return;
    const now = times.slice(6).sort((a, b) => a - b)[10];
    times = [];
    const dots = thrift;
    if (before && now > before * 0.85) {
      thrift /= 0.7;
      judged = true;
    } else if (now > 21 && win.dense > 1.2) {
      before = now;
      thrift *= 0.7;
    } else if (before) judged = true;
    if (dots === thrift) return;
    win.dense = most();
    cloth.size(win.w, win.tall, win.dense, way(), pull());
    told = "";
  };
  const measure = () => {
    const w = root.clientWidth;
    const turned = w !== win.w;
    // where two fingers have brought the page nearer Safari counts only what is still seen of it
    const near = Math.max(1, w / innerWidth);
    if (!turned && near > 1.05) return;
    const inner = Math.round(innerHeight * near);
    // on a phone the bars of the browser come and go: the page keeps the height it has with them, and nothing in it jumps
    const other = turned || fine.matches || inner < win.h - 1 || inner > win.h * 1.34;
    if (other) {
      win.w = w;
      win.h = fine.matches ? inner : Math.min(inner, probe("100svh") || inner);
    }
    if (other || inner > win.tall) {
      const big = probe("100lvh") || inner;
      const glass = !fine.matches && screen.height > inner && (screen.height > screen.width) === (inner > w) ? Math.min(screen.height, inner * 1.4) : inner;
      win.tall = Math.ceil(fine.matches ? inner : Math.max(inner, big, glass));
      win.dense = most();
      root.style.setProperty("--h", `${win.h}px`);
      root.style.setProperty("--tall", `${win.tall}px`);
      canvas && Object.assign(canvas.style, { width: `${w}px`, height: `${win.tall}px` });
    }
    const scenes = [...document.querySelectorAll("[data-scene]")];
    const sizes = () => [win.w, win.h, $("main").offsetHeight, ...scenes.map((el) => el.querySelector(".words")?.offsetHeight)].join();
    if (sizes() === known) return;
    const at = scrollY;
    head = parseFloat(getComputedStyle(root).getPropertyValue("--head")) || 58;
    // letters somebody has made larger, or a very low window: there the covers lie higher, until every word has its room
    for (const el of scenes) {
      const words = el.querySelector(".words");
      if (!words) continue;
      el.style.removeProperty("--t");
      const top = parseFloat(getComputedStyle(words).top);
      const more = top + words.offsetHeight - win.h;
      if (more > 0) el.style.setProperty("--t", `${Math.max(win.h * 0.2 + head, top - more).toFixed(1)}px`);
    }
    rests = scenes.map((el) => {
      const words = el.querySelector(".words");
      const y = Math.round(el.getBoundingClientRect().top + at);
      const r = { name: el.dataset.scene, y, el, words, hem: win.h * 0.5, leaves: 0, gone: 0 };
      if (words) {
        r.top = parseFloat(getComputedStyle(words).top);
        r.hem = r.top - head;
        r.leaves = y + el.offsetHeight - parseFloat(getComputedStyle(el).paddingTop) - words.offsetHeight;
        r.gone = r.leaves + words.offsetHeight + head - SEWN + 6;
      }
      return r;
    });
    const fifth = Math.round(win.h * 0.2);
    const door = rests.find((r) => r.name === "door");
    door.hem = rests[rests.length - 1].hem = fifth;
    // the covers go over everything when the door's sentence comes, and the one before it has gone under the hem
    shutAt = Math.min(Math.max(door.y - (win.h * 0.93 - door.top), rests[rests.indexOf(door) - 1].gone), door.y - win.h * 0.14);
    blocks = [
      { el: $(".go-on"), hem: 0 },
      ...rests.filter((r) => r.words).map((r) => ({ el: r.words, hem: r.hem })),
      ...[...document.querySelectorAll(".ask-for > *, .foot")].map((el) => ({ el, hem: fifth })),
    ];
    for (const b of blocks) b.mask = null;
    known = sizes();
  };
  let blocks = [];
  let known = "";

  /** Where the hem lies when the page is here and nobody pulls, and how much of the first pull is done. */
  const hemAt = (s) => {
    const [first, look] = rests;
    if (shut) return rests[rests.length - 1].hem;
    if (calm.matches) return [...rests].reverse().find((r, i, all) => s >= r.y - (r.y - (all[i + 1]?.y ?? r.y)) * 0.45).hem;
    if (s <= look.y) return mix(first.hem, look.hem, Math.sin((clamp(s / look.y) * Math.PI) / 2));
    for (let i = 1; i < rests.length - 2; i++) {
      const r = rests[i];
      const next = rests[i + 1];
      if (s < r.gone || next.name === "door") return r.hem;
      if (s < next.y) return mix(r.hem, next.hem, ease((s - r.gone) / (next.y - r.gone)));
    }
    return rests[rests.length - 3].hem;
  };
  const sceneAt = (s) => {
    let now = rests[0];
    for (let i = 1; i < rests.length; i++) {
      const from = i === 1 ? rests[1].y * 0.5 : mix(rests[i - 1].gone || rests[i].y, rests[i].y, 0.12);
      if (s >= from) now = rests[i];
    }
    return now;
  };

  // ---- what moves --------------------------------------------------------------------------------------------------------
  let shut = false; // the covers are over the phone
  let base = 0;
  const off = new Spring(); // how far the hem is from where the page wants it
  const late = new Spring(); // where the rest of the cloth still is
  const lit = new Spring(1); // the light of the phone
  const up = new Spring(1); // and how high it stands under the cloth
  const sinks = new Spring(0); // under the covers it slides down
  let hand = null; // a hand on the hem
  let glide = null; // the page is on its way to a place
  let slip = { at: 0, n: 0, on: 0 };
  let breath = 0;
  let quiet = performance.now(); // since when nobody has touched anything
  let hem = 0;
  let first = true;
  let raf = 0;
  let last = 0;
  let drew = 0;
  let told = "";
  let lies = null;

  // On a phone every flick comes to rest on a line (page.css); what we move ourselves must not be pulled there on its way.
  const led = (on) => document.documentElement.classList.toggle("is-led", on);
  const scrollTo = (y) => {
    led(true);
    window.scrollTo({ top: y, behavior: "instant" });
  };
  const slipped = (now) => {
    if (!slip.on) return 0;
    const t = (now - slip.on) / 1000;
    const far = clamp(win.h * 0.135, 74, 104);
    if (t < SLIP.down) return far * ease(t / SLIP.down);
    if (t < SLIP.down + SLIP.rests) return far;
    if (t < SLIP.down + SLIP.rests + SLIP.back) return far * (1 - ease((t - SLIP.down - SLIP.rests) / SLIP.back));
    slip.on = 0;
    slip.at = now;
    return 0;
  };
  /** Somebody is here: whatever moves by itself stops where it is. */
  const touched = () => {
    const now = performance.now();
    if (slip.on) {
      off.x += slipped(now);
      slip.on = 0;
    }
    slip.at = now;
    quiet = now;
  };

  const frame = (now) => {
    raf = 0;
    if (document.hidden) return void (last = 0);
    const ms = last ? now - last : 0;
    const dt = ms ? Math.min(0.05, ms / 1000) : 1 / 60;
    last = now;
    const { hidden, still } = get();
    const resting = calm.matches || still;
    let busy = false;

    // the page is taken to a place, or a hand moves it
    if (glide) {
      const k = clamp((now - glide.from) / glide.ms);
      scrollTo(mix(glide.a, glide.b, glide.ease(k)));
      if (k >= 1) {
        const then = glide.then;
        glide = null;
        then?.();
      } else busy = true;
    }
    if (!glide && !hand) led(false);
    const s = clamp(scrollY, 0, 1e6);
    const was = base;
    const shutNow = s > shutAt + (shut ? -10 : 10);
    if (shutNow !== shut) shut = shutNow;
    base = hidden ? OUT : hemAt(s);
    const jump = base - was;
    if (first || (calm.matches && !hidden)) off.x = off.v = 0;
    else if (Math.abs(jump) > 40 && !hand) off.x -= jump; // one pull, and not a leap

    // the hint: after a while the covers slip a little by themselves, and come back
    if (!resting && !hidden && !hand && !glide && s < 4 && !slip.on && slip.n < 3) {
      const wait = slip.n ? SLIP.then[slip.n - 1] : SLIP.first;
      if (now - Math.max(slip.at, quiet) > wait * 1000) {
        slip.on = now;
        slip.n++;
      } else later(wait * 1000 - (now - Math.max(slip.at, quiet)) + 20);
    }
    if (hand) {
      off.x = hand.y - base;
      off.v = hand.v;
      busy = true;
    } else if (off.step(0, HAND, dt)) busy = true;
    const slid = slipped(now);
    if (slip.on) busy = true;
    const before = hem;
    hem = base + off.x + slid;
    if (first || calm.matches) late.x = hem;
    else if (late.step(hem, FOLDS, dt)) busy = true;
    const covered = shut || hidden;
    const down = covered && !calm.matches ? 1 : 0;
    if (first || calm.matches) {
      lit.x = covered ? 0 : 1;
      up.x = lit.x;
      sinks.x = 0;
    } else {
      if (lit.step(covered ? 0 : 1, pace(covered ? 0.62 : 0.5), dt)) busy = true;
      if (up.step(covered ? 0 : 1, pace(covered ? 0.95 : 0.5), dt)) busy = true;
      if (sinks.step(down, HAND, dt)) busy = true;
    }
    if (warm.step(dt, hem - before)) busy = true;

    // the thing: it comes up with the page, and lies straight once it is out
    const p = clamp(s / rests[1].y);
    const scene = sceneAt(s);
    // read everything first, and then write
    const box = phone.getBoundingClientRect();
    const tops = blocks.map((b) => b.el.getBoundingClientRect().top);
    const words = tops[0];
    const turn = TILT * (1 - ease(p * 1.15));
    const sink = sinks.x * win.h * 0.3;
    body.style.transform = `translate3d(0,${sink.toFixed(1)}px,0) rotate(${turn.toFixed(5)}rad)`;
    body.style.visibility = covered && up.x < 0.03 ? "hidden" : "";
    wakes.style.opacity = (1 - ease((p - 0.24) / 0.22)).toFixed(3);
    ember.style.opacity = (1 - ease((p - 0.38) / 0.36)).toFixed(3);
    if (served || p > 0) show.show(scene.words && FOOT[scene.name] && scene.name !== "look" ? scene.name : s > rests[1].gone && covered ? "when" : "home", p > 0.12);
    show.look(!covered && p > 0.9);

    // words go out under the sewn hem
    for (const [i, b] of blocks.entries()) {
      // the first line has gone when the second has come, also where the covers hardly went down (a very low window)
      const cut = Math.max(b.hem, hem) + SEWN - tops[i] + (i ? 0 : 90 * ease((p - 0.7) / 0.3));
      const m = cut + GONE <= 0 || tops[i] > win.tall ? "" : `linear-gradient(to bottom, transparent ${cut.toFixed(1)}px, #000 ${(cut + GONE).toFixed(1)}px)`;
      if (m !== b.mask) {
        b.mask = m;
        b.el.style.webkitMaskImage = m;
        b.el.style.maskImage = m;
      }
    }
    place(hem, s, hidden);

    // it breathes while it lies there and nobody has looked
    const breathes = !resting && !covered && p < 0.6;
    if (breathes) breath += dt;
    const b = breathes || still ? Math.sin(breath * 1.12 + 0.35 * Math.sin(breath * 1.12)) * (1 - ease(p / 0.6)) : 0;

    // until the living cloth lies over it, the still picture goes with the hem
    if (!over) {
      laid.style.transform = `translate3d(0,${(hem - rests[0].hem).toFixed(1)}px,0)`;
      laid.classList.toggle("made", p > 0.35 || covered);
    }
    if (cloth) {
      if (!alive) {
        try {
          if (!cloth.ready()) busy = true;
          else if (first || !drew) cloth.size(win.w, win.tall, win.dense, way(), pull());
        } catch {
          plain();
          anew();
        }
      }
      if (cloth?.ready()) {
        const half = [box.width / 2, box.height / 2];
        const cx = box.left + half[0];
        const cy = box.top + half[1] + sink;
        const state = {
          hem,
          lag: soft(late.x - hem),
          plain: contrast.matches ? 1 : 0,
          night: 1,
          thing: [cx, cy, Math.cos(turn), Math.sin(turn)],
          body: [half[0], half[1], half[0] * 0.31, 9 * (half[0] / 118)],
          lift: up.x * (1 + 0.07 * b),
          lamp: [0, -half[1] * 0.58, half[1] * 0.41, 0.92 * (1 - ease(p * 1.1)) * lit.x * (1 + 0.15 * b)],
          foot: [0, hem + 40 - cy, half[1] * 0.62, (FOOT[scene.name] ?? 0.13) * ease((p - 0.2) / 0.6) * lit.x],
          burn: Math.max(hem + head - 8, words - 8),
          fade: clamp(win.h * 0.2, 60, 130), // over so much the light goes down to what words can bear
          touch: warm.touch,
          warm: warm.warm,
        };
        // what is only breathing is drawn thirty times a second
        const key = JSON.stringify([state.hem, state.lag, state.thing, state.lift, state.lamp, state.foot, state.burn, warm.warm, warm.touch].flat().map((v) => (typeof v === "number" ? Math.round(v * 300) : [...v].map((x) => Math.round(x * 30)))));
        if (key !== told && (busy || now - drew > 31)) {
          told = key;
          cloth.thing(half[0], half[1], half[0] * 0.31, 42 * (half[0] / 118));
          cloth.draw(state);
          lies = state;
          if (alive && busy && drew && ms) watch(ms);
          drew = now;
          if (!alive) {
            alive = true;
            canvas.classList.add("up");
            setTimeout(() => {
              if (!alive) return;
              over = true;
              root.classList.add("living");
              root.classList.remove("plain");
            }, 700);
          }
        }
      }
    }
    first = false;
    onHem?.(hem, hidden);
    if (busy || breathes) go();
    else last = 0;
  };
  const soft = (lag) => lag / (1 + Math.abs(lag) / 72);
  const way = () => (win.w > 1000 ? 2.1 : 0);
  const pull = () => win.w / 2 + Math.min(win.w * 0.61, 760);
  const go = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  let timer = 0;
  const later = (ms) => {
    clearTimeout(timer);
    timer = setTimeout(go, ms);
  };
  let onHem = null;

  // ---- hands -------------------------------------------------------------------------------------------------------------
  const grip = document.createElement("div");
  grip.className = "grip";
  const silk = document.createElement("div");
  silk.className = "silk";
  bed.after(silk, grip);
  let pads = "";
  /** The hem can be taken anywhere along it; on the first screen, and when the covers are over everything, all of the silk. */
  const place = (y, s, hidden) => {
    const open = hidden ? "all" : s < 6 && !shut ? "silk" : sceneAt(s).name === "end" ? "none" : "hem";
    const key = `${open} ${Math.round(y)}`;
    if (key === pads) return;
    pads = key;
    grip.style.transform = `translate3d(0,${(y - 34).toFixed(0)}px,0)`;
    grip.hidden = open === "none" || open === "all";
    silk.hidden = open !== "silk" && open !== "all";
    silk.style.top = `${open === "all" ? 0 : Math.max(0, Math.round(y))}px`;
  };

  const glideTo = (y, ms, curve, then) => {
    if (calm.matches) {
      scrollTo(y);
      go();
      return then?.();
    }
    glide = { a: scrollY, b: y, from: performance.now(), ms, ease: curve, then };
    go();
  };
  const sure = (k) => (k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2); // slow, sure, slow
  const settles = (k) => 1 - (1 - k) ** 4;
  /** Go on, look. */
  const look = (focus) => {
    touched();
    const at = rests[1];
    glideTo(at.y, 1300, sure, () => {
      if (!focus) return;
      at.el.tabIndex = -1;
      at.el.focus({ preventScroll: true });
    });
  };

  const take = (x, y, kind) => {
    touched();
    glide = null;
    hand = null;
    return { x, y, kind, hem0: hem, s0: scrollY, own: false, moves: [[performance.now(), y]] };
  };
  /** Which place the page goes to when the covers are pulled down from here, and when they are pulled up. */
  const ways = () => {
    const now = [...rests].reverse().find((r) => scrollY >= r.y - 30) ?? rests[0];
    const i = rests.indexOf(now);
    if (now.name === "door") return [i - 1, i, i];
    if (now.name === "when") return [i, i, i + 1];
    return [i + 1, i, Math.max(0, i - 1)];
  };
  const drag = (g, x, y) => {
    const dy = y - g.y;
    if (!g.own) {
      if (Math.hypot(x - g.x, dy) < 5) return;
      g.own = true;
      g.ways = ways();
    }
    const now = performance.now();
    g.moves.push([now, y]);
    while (g.moves.length > 2 && now - g.moves[0][0] > 90) g.moves.shift();
    const v = now > g.moves[0][0] ? ((y - g.moves[0][1]) / (now - g.moves[0][0])) * 1000 : 0;
    if (get().hidden) {
      hand = { y: clamp(OUT + Math.max(0, dy) + Math.min(64, Math.max(0, dy) * 0.6), OUT, win.h * 0.94), v };
      g.far = dy;
      g.v = v;
      return go();
    }
    // one to one under the finger; only past where it can go it holds back
    let at = g.hem0 + dy;
    const low = win.h * 0.93;
    const high = win.h * 0.14;
    if (at > low) at = low + (at - low) * 0.25;
    if (at < high) at = high + (at - high) * 0.25;
    hand = { y: at, v };
    const [down, here, above] = g.ways;
    const reach = win.h * 0.3;
    const to = dy > 0 ? down : above;
    g.to = to;
    g.k = clamp(Math.abs(dy) / reach);
    g.v = v;
    if (to !== here) scrollTo(mix(g.s0, rests[to].y, g.k));
    go();
  };
  const release = (g, cancelled) => {
    if (!g.own) return false;
    touched();
    // a hand that lay still before it let go throws nothing
    const v = performance.now() - g.moves[g.moves.length - 1][0] > 90 ? 0 : g.v ?? 0;
    hand = null;
    if (get().hidden) {
      if (!cancelled && (g.far > win.h * 0.14 || v > 500)) set({ hidden: false });
      go();
      return true;
    }
    const [down, here, above] = g.ways;
    const along = g.to === above && above !== here ? -v : v;
    const on = g.to !== here && !cancelled && (g.k > 0.38 ? along > -250 : along > 380);
    const target = on ? rests[g.to].y : down === here && above === here ? g.s0 : rests[here].y;
    glideTo(target, 620, settles);
    return true;
  };

  let held = null;
  const line = $(".go-on");
  // Fingers. Only a pull down is ours, and only where the covers can go further down: on all the silk of the first screen, and
  // at the hem when the phone has just come out. Every other way a thumb can go is the page's own scrolling, wherever it begins.
  const start = (e) => {
    // where a second finger comes the first one has let go; and a page somebody has brought nearer is moved by nobody but them
    if (held) release(held, true);
    held = null;
    const first = scrollY < 6;
    const again = e.currentTarget === grip && sceneAt(scrollY) === rests[1];
    if (e.touches.length > 1 || (window.visualViewport?.scale ?? 1) > 1.05 || !(first || again || get().hidden)) return;
    const t = e.touches[0];
    held = take(t.clientX, t.clientY, e.currentTarget === grip ? "hem" : "silk");
  };
  const move = (e) => {
    if (!held || !e.cancelable) return;
    const t = e.touches[0];
    const dx = t.clientX - held.x;
    const dy = t.clientY - held.y;
    if (!held.own && !get().hidden && (dy <= 0 || Math.abs(dx) > Math.abs(dy))) return Math.hypot(dx, dy) > 3 ? void (held = null) : undefined;
    e.preventDefault();
    drag(held, t.clientX, t.clientY);
  };
  const end = (e) => {
    const g = held;
    held = null;
    if (!g) return;
    if (release(g, e.type === "touchcancel")) e.cancelable && e.preventDefault(); // no click after a pull
  };
  for (const el of [grip, silk, line]) {
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
  }
  // a mouse or a pen
  let pulled = false;
  for (const el of [grip, silk]) {
    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" || e.button) return;
      pulled = false;
      held = take(e.clientX, e.clientY, "hem");
      el.setPointerCapture(e.pointerId);
      root.classList.add("pulls");
    });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch" || !held) return;
      drag(held, e.clientX, e.clientY);
      pulled = held.own;
    });
    const up = (e) => {
      if (e.pointerType === "touch" || !held) return;
      const g = held;
      held = null;
      root.classList.remove("pulls");
      release(g, e.type === "pointercancel");
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }
  silk.addEventListener("click", () => {
    if (pulled || get().hidden) return void (pulled = false);
    if (scrollY < 6) look(false);
  });
  grip.addEventListener("click", () => !pulled && scrollY < 6 && look(false));
  line.addEventListener("click", (e) => {
    e.preventDefault();
    look(e.detail === 0);
  });
  // under the covers a wheel is a pull as well
  let wheeled = 0;
  silk.addEventListener(
    "wheel",
    (e) => {
      if (!get().hidden) return;
      e.preventDefault();
      wheeled = e.deltaY > 0 ? wheeled + e.deltaY : 0;
      if (wheeled > 160) {
        wheeled = 0;
        set({ hidden: false });
      }
    },
    { passive: false },
  );

  // the blush: wherever a finger or a pointer lies on the cloth
  const feel = (x, y) => {
    if (calm.matches) return;
    if (y > hem + 6) warm.at(x, y);
    else warm.leave();
    go();
  };
  addEventListener("pointermove", (e) => e.pointerType !== "touch" && feel(e.clientX, e.clientY), { passive: true });
  document.addEventListener("pointerleave", () => (warm.leave(), go()));
  addEventListener("touchstart", (e) => feel(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  addEventListener("touchmove", (e) => feel(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  for (const kind of ["touchend", "touchcancel"]) addEventListener(kind, () => (warm.leave(), go()), { passive: true });

  // ---- the page ----------------------------------------------------------------------------------------------------------
  let seen = scrollY;
  addEventListener(
    "scroll",
    () => {
      // only somebody's own scrolling counts as a touch; ours is announced by `glide` and `hand`
      if (!glide && !hand && Math.abs(scrollY - seen) > 1) touched();
      seen = scrollY;
      go();
    },
    { passive: true },
  );
  const stops = () => {
    glide = null;
    led(false);
  };
  addEventListener("wheel", stops, { passive: true });
  addEventListener("touchstart", stops, { passive: true });
  // Space, Page Down and Page Up go from place to place: a window's worth of scrolling would come to rest between two
  // sentences. Where a button has the focus Space is the button's, and behind the last place they are the browser's.
  const turns = (e) => {
    const on = e.key === "PageDown" || (e.key === " " && !e.shiftKey);
    if (!(on || e.key === "PageUp" || e.key === " ") || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || get().hidden) return false;
    if (e.key === " " && e.target.closest?.("button, input, textarea, select")) return false;
    const from = glide ? glide.b : scrollY;
    const to = on ? rests.find((r) => r.y > from + 8) : [...rests].reverse().find((r) => r.y < from - 8);
    if (!to) return false;
    e.preventDefault();
    if (to === rests[1] && from < 6) look(false);
    else {
      touched();
      glideTo(to.y, 900, settles);
    }
    return true;
  };
  addEventListener("keydown", (e) => ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(e.key) && !turns(e) && stops());
  document.addEventListener("visibilitychange", () => {
    show.look(false);
    quiet = performance.now();
    anew();
    go();
  });
  let fits = 0;
  const again = () => {
    const was = { ...win };
    measure();
    // Only another window puts everything into its place at once. The bars of a phone's browser come and go in the middle of a
    // pull, and there nothing may leap.
    if (win.w !== was.w || win.h !== was.h) first = true;
    // while somebody drags the corner of the window the sheet is only stretched; it is laid again when they let go
    if (drew && (win.tall !== was.tall || win.w !== was.w)) {
      clearTimeout(fits);
      fits = setTimeout(() => {
        if (cloth) cloth.size(win.w, win.tall, win.dense, way(), pull());
        told = "";
        go();
      }, 120);
    }
    told = "";
    go();
  };
  addEventListener("resize", again);
  new ResizeObserver(again).observe($("main"));
  calm.addEventListener?.("change", again);
  contrast.addEventListener?.("change", again);
  listen(() => {
    touched();
    go();
  });

  open();
  again();
  const src = getComputedStyle(laid).backgroundImage.match(/url\("?([^")]+)/)?.[1];
  if (src) {
    const img = new Image();
    img.onload = img.onerror = serve;
    img.src = src;
  } else serve();
  setTimeout(serve, 2500);
  return {
    /** The cloth as it lies now, from 30 points over its edge down: scripts/stills.mjs keeps it as the first picture. */
    picture(type, quality, { dense, tall, made }) {
      const dark = [0, 0, 1, 0];
      cloth.size(win.w, tall, dense, way(), pull());
      cloth.draw({ ...lies, lag: 0, lift: made ? 0 : 1, lamp: made ? dark : lies.lamp, foot: made ? dark : lies.foot });
      const c = document.createElement("canvas");
      const top = Math.round((lies.hem - 30) * dense);
      c.width = canvas.width;
      c.height = canvas.height - top;
      const x = c.getContext("2d");
      x.drawImage(canvas, 0, -top);
      // its foot runs out into the plain dark behind it: a window higher than any we thought of shows no edge
      const out = x.createLinearGradient(0, c.height - 26 * dense, 0, c.height);
      out.addColorStop(0, "#0000");
      out.addColorStop(1, "#000");
      x.globalCompositeOperation = "destination-out";
      x.fillStyle = out;
      x.fillRect(0, c.height - 26 * dense, c.width, 26 * dense);
      return c.toDataURL(type, quality);
    },
    get lies() {
      return lies;
    },
    /** The rows of the window in which the sky is seen. */
    sky: () => (hem < 4 ? null : [0, Math.min(win.tall, hem + win.h * 0.2)]),
    onHem: (f) => (onHem = f),
    get tall() {
      return win.tall;
    },
    go,
    look,
  };
}
