// The year without the light: the same thirteen months as thin lines, each night a brighter piece of its month's line.
// Loaded only where WebGL cannot run (lights/stage.js, plain).
import { useLayoutEffect, useRef } from "react";
import { yearRows } from "../lights/data.js";
import { yearOf } from "../lib/example.js";
import { alongYear } from "../lights/stage.js";

const W = 1000;
const H = 620;
const TOP = 66; // px above the furthest month, where its date stands (page.css, .horizons)

export default function Horizons({ today = new Date() }) {
  const svg = useRef(null);
  const months = yearOf(today).map((m) => ({ ...m, nights: m.nights.map((n) => ({ at: alongYear(n.d), s: n.s, hue: 0.5 })) }));
  const { width, height, bytes } = yearRows(months, 160);
  const back = height - 1;
  const tonight = alongYear(today.getDate());
  const base = (k) => H * Math.pow(1 - k / back, 1.32);
  const rise = (k, u) => (bytes[(k * width + Math.round(u * (width - 1))) * 4] / 255) * 58 * (1 - (0.38 * k) / back);
  const y = (k, u) => base(k) - rise(k, u);
  const line = (k, a, b) => {
    const n = Math.max(2, Math.ceil((b - a) * 60));
    return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
      .map((u, i) => `${i ? "L" : "M"}${(u * W).toFixed(1)} ${y(k, u).toFixed(1)}`)
      .join("");
  };
  const dot = (k) => `M${(tonight * W).toFixed(1)} ${y(k, tonight).toFixed(1)}h.01`;
  // the two words of the year stand clear of their own nights
  useLayoutEffect(() => {
    const land = svg.current.closest(".land").style;
    const share = (k) => `${(rise(k, tonight) / H).toFixed(4)} * (100% - ${TOP}px)`;
    land.setProperty("--ago", `calc(${TOP}px - ${share(back)})`);
    land.setProperty("--now", `calc(${share(0)} - 20px)`);
    return () => ["--ago", "--now"].forEach((k) => land.removeProperty(k));
  });
  return (
    <svg ref={svg} className="horizons" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <linearGradient id="ground" x1="0" y1={H - 40} x2="0" y2={H + 60} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#040302" />
        <stop offset="1" stopColor="#040302" stopOpacity="0" />
      </linearGradient>
      {months
        .map((m, k) => (
          <g key={k}>
            <path d={`${line(k, 0, 1)}V${k ? base(k - 1).toFixed(1) : H + 60}H0Z`} fill={k ? "#040302" : "url(#ground)"} />
            <path d={line(k, 0, 1)} className="edge" />
            {m.nights.map((n, i) => (
              <path key={i} d={line(k, Math.max(0, n.at - 0.016), Math.min(1, n.at + 0.016))} className="night-on" style={{ opacity: n.s }} />
            ))}
            {(k === 0 || k === back) && <path d={dot(k)} className="night-on tonight-on" />}
          </g>
        ))
        .reverse()}
    </svg>
  );
}
