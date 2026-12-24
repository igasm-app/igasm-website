// The year without the light: the same thirteen months as thin lines, each night a brighter piece of its month's line.
// Loaded only where WebGL cannot run (lights/stage.js, plain).
import { yearRows } from "../lights/data.js";
import { yearOf } from "../lib/example.js";
import { alongYear } from "../lights/stage.js";

const W = 1000;
const H = 620;

export default function Horizons({ today = new Date() }) {
  const months = yearOf(today).map((m) => ({ ...m, nights: m.nights.map((n) => ({ at: alongYear(n.d), s: n.s, hue: 0.5 })) }));
  const { width, height, bytes } = yearRows(months, 160);
  const y = (k, u) => {
    const f = k / (height - 1);
    const base = H * Math.pow(1 - f, 1.32);
    return base - (bytes[(k * width + Math.round(u * (width - 1))) * 4] / 255) * 58 * (1 - 0.38 * f);
  };
  const line = (k, a, b) => {
    const n = Math.max(2, Math.ceil((b - a) * 60));
    return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
      .map((u, i) => `${i ? "L" : "M"}${(u * W).toFixed(1)} ${y(k, u).toFixed(1)}`)
      .join("");
  };
  return (
    <svg className="horizons" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      {months
        .map((m, k) => (
          <g key={k}>
            <path d={`${line(k, 0, 1)}V${H + 40}H0Z`} className="earth" />
            <path d={line(k, 0, 1)} className="edge" />
            {m.nights.map((n, i) => (
              <path key={i} d={line(k, Math.max(0, n.at - 0.016), Math.min(1, n.at + 0.016))} className="night-on" style={{ opacity: n.s }} />
            ))}
          </g>
        ))
        .reverse()}
    </svg>
  );
}
