// THE ROOM'S CLOCK. The moving gradient is locked (src/components/Background.jsx): what it draws never changes here,
// only WHEN it draws. Its library reads time from THREE.Clock, so that clock, and nothing else on the page, is given a
// hand to hold it: `hold` stops the gradient on the very frame it shows and `letGo` goes on from there, with no jump.
// While held, react-three-fiber's own loop is stopped too, so a still page draws nothing.
import { Clock } from "three";
import { _roots } from "@react-three/fiber";

let shift = 0;
let heldAt = null;
const now = () => (heldAt ?? performance.now()) + shift;

Clock.prototype.start = function () {
  this.startTime = now();
  this.oldTime = this.startTime;
  this.elapsedTime = 0;
  this.running = true;
};
Clock.prototype.getDelta = function () {
  if (this.autoStart && !this.running) {
    this.start();
    return 0;
  }
  if (!this.running) return 0;
  const t = now();
  const d = (t - this.oldTime) / 1000;
  this.oldTime = t;
  this.elapsedTime += d;
  return d;
};

const loop = (mode) => {
  for (const root of _roots.values()) {
    const s = root.store.getState();
    if (s.frameloop !== mode) s.setFrameloop(mode);
    s.invalidate();
  }
};

/** Stop on this frame. */
export function hold() {
  if (heldAt != null) return;
  heldAt = performance.now();
  loop("demand");
}

/** Go on from the frame it stopped at. */
export function letGo() {
  if (heldAt == null) return;
  shift -= performance.now() - heldAt;
  heldAt = null;
  loop("always");
}

/** For Reduce Motion: hold at one good moment (seconds after the start), drawn once. */
export function holdAt(seconds) {
  hold();
  shift += seconds * 1000;
  loop("demand");
}

/** True once the gradient has a canvas and a scene to draw. */
export const ready = () => _roots.size > 0 && [..._roots.values()].every((r) => r.store.getState().internal.active);
