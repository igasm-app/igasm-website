// SMALL LIGHTS among the words: a thread of light under a word, the sheet and the two discs on the page of a code. The same film as on the home page and in
// the app (src/lights/film.js). One canvas that nobody sees draws them all; what it drew is copied where it belongs and is
// then a still that costs nothing.
import { THREAD, VERT } from "../lights/film.js";

let gl; // undefined: not asked for yet, null: not here
let sheet;
const made = {};
const texts = { thread: THREAD };
/** One more picture this canvas can draw. */
export const teach = (name, text) => void (texts[name] = text);

function open() {
  if (gl !== undefined) return gl;
  sheet = document.createElement("canvas");
  gl = sheet.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  sheet.addEventListener("webglcontextlost", () => (gl = null));
  return gl;
}
function program(name) {
  if (made[name]) return made[name];
  const id = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, texts[name]]]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    gl.attachShader(id, s);
  }
  gl.bindAttribLocation(id, 0, "a");
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
    if (import.meta.env?.DEV) console.error(name, gl.getProgramInfoLog(id), ...gl.getAttachedShaders(id).map((s) => gl.getShaderInfoLog(s)));
    return (made[name] = null);
  }
  return (made[name] = id);
}

/** Draw one light on `to`, a canvas of w by h css pixels, no sharper than `sharp`. False where there is no light to be had. */
export function draw(to, w, h, name, values, sharp = 3) {
  if (!open()) return false;
  const p = program(name);
  if (!p) return false;
  const dpr = Math.min(sharp, window.devicePixelRatio || 1);
  const W = Math.ceil(w * dpr);
  const H = Math.ceil(h * dpr);
  if (sheet.width < W || sheet.height < H) {
    sheet.width = Math.max(sheet.width, W);
    sheet.height = Math.max(sheet.height, H);
  }
  gl.viewport(0, sheet.height - H, W, H);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(p);
  const all = { uView: [w, h], uOrg: [0, 0], uBox: [0, 0, w, h], uT: 3.1, uA: 1, ...values };
  for (const k in all) {
    const at = gl.getUniformLocation(p, k);
    const v = all[k];
    if (at) Array.isArray(v) ? gl[`uniform${v.length}f`](at, ...v) : gl.uniform1f(at, v);
  }
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  if (to.width !== W || to.height !== H) {
    to.width = W;
    to.height = H;
    to.style.width = `${w}px`;
    to.style.height = `${h}px`;
  }
  const x = to.getContext("2d");
  x.clearRect(0, 0, W, H);
  x.drawImage(sheet, 0, 0, W, H, 0, 0, W, H);
  return true;
}

const SIDE = 26; // the room a thread needs round itself
const OVER = 14;
const UNDER = 34;
/** A thread of light `w` wide. */
export const thread = (to, w, much = 1, hue = 0.42) =>
  draw(to, w + SIDE * 2, OVER + UNDER, "thread", { uP0: [SIDE, OVER], uP1: [SIDE + w, OVER], uS: much, uHue: hue, uFloor: 1, uGo: 0, uSoft: 10 });

export const still = () => document.documentElement.classList.contains("is-still") || matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * THE LIGHT UNDER ONE WORD OF SEVERAL. `to(word)` moves it there: it slides from where it is, front edge first, or, for those
 * who want nothing to move, goes out here and comes on there.
 */
export function under(box, { drop = 3, much = 1 } = {}) {
  const c = document.createElement("canvas");
  c.className = "thread";
  c.setAttribute("aria-hidden", "true");
  let word = null;
  let was = null;
  const place = (el) => {
    // where the words themselves end, not their box
    const r = document.createRange();
    r.selectNodeContents(el);
    const b = r.getBoundingClientRect();
    const o = box.getBoundingClientRect();
    const last = [...r.getClientRects()].pop() || b;
    return { x: last.left - o.left, y: last.bottom - o.top + drop, w: Math.max(16, last.width) };
  };
  const put = (glide) => {
    if (!word) return;
    const at = place(word);
    if (!thread(c, at.w, much)) return;
    if (!c.isConnected) box.append(c);
    const end = `translate(${(at.x - SIDE).toFixed(1)}px, ${(at.y - OVER).toFixed(1)}px)`;
    const now = getComputedStyle(c).transform;
    c.style.transform = end;
    if (glide && was && !still()) {
      const m = new DOMMatrix(now === "none" ? "" : now);
      const k = (was.w + SIDE * 2) / (at.w + SIDE * 2);
      c.animate([{ transform: `translate(${m.e}px, ${m.f}px) scaleX(${k})` }, { transform: `${end} scaleX(1)` }], { duration: 420, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    } else if (glide) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease" });
    was = at;
  };
  new ResizeObserver(() => put(false)).observe(box);
  return {
    to(el) {
      if (el === word) return;
      word = el;
      if (el) put(true);
      else {
        was = null;
        c.remove();
      }
    },
    again: () => put(false),
  };
}
