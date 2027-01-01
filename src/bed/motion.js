// HOW THINGS COME TO REST HERE: a spring that is critically damped, worked out exactly for any step of time, so it is the
// same at 60 and at 120 pictures a second and after a hitch. It never goes past its place and back.

/** About the time in seconds until it lies still. */
export const pace = (seconds) => (2 * Math.PI) / seconds;

export class Spring {
  constructor(x = 0) {
    this.x = x;
    this.v = 0;
  }
  /** One step of `dt` seconds towards `to`. True while it still moves. */
  step(to, w, dt) {
    const d = this.x - to;
    // thrown at its place it slows down in time, and does not run past it
    if (d !== 0 && Math.sign(this.v) === -Math.sign(d) && Math.abs(this.v) > w * Math.abs(d)) this.v = -w * d;
    const e = Math.exp(-w * dt);
    const k = (this.v + w * d) * dt;
    this.x = to + (d + k) * e;
    this.v = (this.v - w * k) * e;
    if (Math.abs(this.x - to) < 0.02 && Math.abs(this.v) < 1) {
      this.x = to;
      this.v = 0;
      return false;
    }
    return true;
  }
}

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const ease = (x) => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};

/** How the covers move, on every page: how the hem comes to rest and the folds behind it, how far under the hem words go out and over how much, and where it lies when the covers are over everything. */
export const HAND = pace(0.42);
export const FOLDS = pace(0.5);
export const SEWN = 36;
export const GONE = 28;
export const OUT = -64;
/** The folds stay behind, but never far. */
export const soft = (lag) => lag / (1 + Math.abs(lag) / 72);
