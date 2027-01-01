// THE BLUSH, the app's answer to every touch: where a finger or a pointer lies on the silk, it is warm under the cloth. The
// warmth follows, and goes out behind it. Five places at most, as the shader takes them: where each is and where it was.
import { clamp } from "./motion.js";

const PLACES = 5;
const APART = 44; // so far a finger goes before it leaves a place behind
const COMES = 9; // a second
const GOES = 1.5;

export function blush() {
  const places = []; // newest last: { x, y, fx, fy, on, held }
  const touch = new Float32Array(PLACES * 4);
  const warm = new Float32Array(PLACES);
  return {
    touch,
    warm,
    at(x, y) {
      let p = places[places.length - 1];
      if (!p || !p.held) places.push((p = { x, y, fx: x, fy: y, on: 0, held: true }));
      else if (Math.hypot(x - p.fx, y - p.fy) > APART) {
        p.held = false;
        places.push((p = { x, y, fx: p.x, fy: p.y, on: p.on * 0.86, held: true }));
      } else {
        p.x = x;
        p.y = y;
      }
      while (places.length > PLACES) places.shift();
    },
    leave() {
      for (const p of places) p.held = false;
    },
    /** True while anything is warm. `dy`: how far the cloth has gone under what was left behind. */
    step(dt, dy = 0) {
      for (const p of places) {
        p.on = p.held ? p.on + (1 - p.on) * (1 - Math.exp(-dt * COMES)) : p.on * Math.exp(-dt * GOES) - dt * 0.02;
        if (!p.held) {
          p.y += dy;
          p.fy += dy;
        }
      }
      for (let i = places.length; i--; ) if (places[i].on <= 0.004 && !places[i].held) places.splice(i, 1);
      warm.fill(0);
      places.forEach((p, i) => {
        touch.set([p.x, p.y, p.fx, p.fy], i * 4);
        warm[i] = clamp(p.on);
      });
      return places.length > 0;
    },
  };
}
