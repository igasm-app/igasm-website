// THE DATA BEHIND THE LIGHT: a log turned into a small picture the shaders read (ported from the app's
// features/art/profile.ts). One row of samples, never a loop over nights in a pixel. Pure.

export const HUE = { rose: 0, ember: 1 / 3, gold: 2 / 3, plum: 1 };
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const byte = (x) => Math.round(clamp01(x) * 255);
const ease = (x) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const around = (x) => {
  const m = Math.abs(x) % 1;
  return Math.min(m, 1 - m);
};

/** Hue by cycle day: rose through the period, ember after it, gold round the middle, plum before the next. */
export const phaseHue = (day, length = 28, periodEnd = 5, midStart = 12, midEnd = 17) =>
  (ease((day - (periodEnd + 0.5)) / 2.2 + 0.5) + ease((day - (midStart - 0.5)) / 2.2 + 0.5) + ease((day - (midEnd + 0.5)) / 2.6 + 0.5) + ease((day - (length - 0.5)) / 1.5)) / 3;

export const SAMPLES = 720;

/**
 * The ring: each flare { at: 0..1 clockwise from the top, s: strength, wide: share of the ring } laid on the rim. `lived`
 * says how much of the ring has happened (1 everywhere for many cycles, a day for this one); `hue` the hue of a place.
 */
export function ringRow(out, flares, lived, hue) {
  const n = SAMPLES;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n;
    let s = 0;
    for (let k = 0; k < flares.length; k++) {
      const f = flares[k];
      if (f.s <= 0.002) continue;
      const d = around(a - f.at);
      if (d > f.wide * 4.2) continue;
      s += f.s * Math.exp(-(d * d) / (2 * f.wide * f.wide));
    }
    const j = i * 4;
    out[j] = byte(s / (1 + 0.28 * s));
    out[j + 1] = byte(hue(a) / 1.3334);
    out[j + 2] = byte(lived(a));
    out[j + 3] = 255;
  }
  return out;
}

/** Lived until today, fading over a day and a half on both sides, so the top of the ring never shows a seam. */
export const livedUntil = (today, length) => (a) => {
  const pd = (today - 1) / length;
  return 1 - Math.min(ease(((a - pd) * length) / 1.6), ease(((1 - a) * length) / 1.6));
};

/** The year: one row a month. Land rises where nights were close together, light stands behind them. */
export function yearRows(months, width = 256) {
  const n = months.length;
  const bytes = new Uint8Array(width * n * 4);
  for (let m = 0; m < n; m++) {
    const nights = months[m].nights;
    const seed = m * 1.713 + 0.37;
    let top = 1e-6;
    const land = new Float32Array(width);
    for (let i = 0; i < width; i++) {
      const u = (i + 0.5) / width;
      let v = 0;
      for (const q of nights) v += q.s * Math.exp(-((u - q.at) ** 2) / (2 * 0.052 * 0.052));
      // the ground itself: long, low, never the same twice
      land[i] = v + 0.34 * (0.5 + 0.5 * Math.sin(u * 5.1 + seed * 3.1)) + 0.2 * (0.5 + 0.5 * Math.sin(u * 11.7 + seed * 7.7));
      top = Math.max(top, land[i]);
    }
    for (let i = 0; i < width; i++) {
      const u = (i + 0.5) / width;
      let near = 0;
      let air = 0;
      let hue = 0;
      let w = 1e-4;
      for (const q of nights) {
        const d = Math.abs(u - q.at);
        const a = q.s * q.s * Math.exp(-(d * d) / (2 * 0.013 * 0.013));
        const b = q.s * q.s * Math.exp(-d / 0.042);
        near += a;
        air += b;
        hue += b * q.hue;
        w += b;
      }
      const j = (m * width + i) * 4;
      bytes[j] = byte(0.16 + 0.8 * (land[i] / top));
      bytes[j + 1] = byte((w > 2e-3 ? hue / w : 0.4) / 1.3334);
      bytes[j + 2] = byte(near / (1 + 0.35 * near));
      bytes[j + 3] = byte(air / (1 + 0.5 * air));
    }
  }
  return { width, height: n, bytes };
}
