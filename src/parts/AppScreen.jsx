// THE APP'S HOME, on this page. A faithful drawing for now: the words are HTML, the ring is drawn by the page's own light
// at [data-a="homeRing"], every number comes from the app's own layout (402 by 874 points, bench/home1). When a real
// capture exists, pass it as `capture` and it takes the whole screen: <AppScreen capture={{ src, width, height, alt }} />.
import { useEffect, useState } from "react";
import { longDate } from "../lib/example.js";

// The app's own tab signs, line for line (its assets/tabs, 28 points): the ring with today on it, the days of a month,
// two eclipses, the land with a light behind it. The first is the chosen one, so it is filled.
const TABS = [
  [
    "Home",
    <g key="s" className="full">
      <path d="M23.31 10.488A9.95 9.95 0 1 1 17.512 4.69a4.1 4.1 0 0 0 5.798 5.798Z" />
      <circle cx="20.364" cy="7.636" r="2.75" />
    </g>,
  ],
  [
    "Calendar",
    <g key="s">
      <path strokeWidth="2.6" d="M5 8h.01M11 8h.01M17 8h.01M23 8h.01M5 14h.01M11 14h.01M23 14h.01M5 20h.01M11 20h.01M17 20h.01M23 20h.01" />
      <circle strokeWidth="1.75" cx="17" cy="14" r="2.9" />
    </g>,
  ],
  [
    "Together",
    <g key="s">
      <circle cx="10.2" cy="14" r="6.6" />
      <path d="M17.582 7.479a6.6 6.6 0 1 1 0 13.042" />
    </g>,
  ],
  [
    "Insights",
    <g key="s">
      <path d="M3.4 20.6C7.2 20.1 8.8 13 13.2 13c4.2 0 5.4 5.5 11.4 6.1" />
      <path d="M14.472 9.816a4.3 4.3 0 1 1 6.725 4.285" />
    </g>,
  ],
];

export default function AppScreen({ capture }) {
  const [date, setDate] = useState("");
  useEffect(() => setDate(longDate(new Date())), []);
  if (capture) return <img className="app" data-a="phone" src={capture.src} width={capture.width} height={capture.height} alt={capture.alt} loading="lazy" decoding="async" />;
  return (
    <div className="app" data-a="phone" role="img" aria-label="The Home screen of the app: day 15 of the cycle inside a ring of light made of this cycle's nights, the sentence Your desire has tended to be higher around now, one button, Log a moment, and five words for how you are today.">
      <div className="app-in" aria-hidden="true">
        <p className="app-date">{date}</p>
        <span className="app-key app-hide">
          <svg viewBox="0 0 24 24" width="24" height="24">
            <path d="M3.5 12s3-5.600 8.500-5.600S20.500 12 20.500 12s-3 5.600-8.500 5.600S3.500 12 3.500 12ZM5 4.500l14 15" />
          </svg>
        </span>
        <span className="app-key app-settings">
          <svg viewBox="0 0 24 24" width="24" height="24">
            <path d="M4 8h9.500M18 8h2M4 16h2M10.500 16H20" />
            <circle cx="15.750" cy="8" r="2.250" />
            <circle cx="8.250" cy="16" r="2.250" />
          </svg>
        </span>
        <i className="app-ring" data-a="homeRing" />
        <p className="app-of">Day</p>
        <p className="app-num">15</p>
        <p className="app-phase">Mid-cycle, estimated</p>
        <p className="app-line">
          Your desire has tended to be higher
          <br />
          around now.
        </p>
        <span className="app-go">Log a moment</span>
        <p className="app-ask">How are you today?</p>
        <p className="app-five">
          <span>Low</span>
          <span>Flat</span>
          <span>Okay</span>
          <span className="on">Good</span>
          <span>Great</span>
        </p>
        <div className="app-tabs">
          {TABS.map(([name, sign], i) => (
            <span key={name} className={i === 0 ? "on" : undefined}>
              <svg viewBox="0 0 28 28" width="28" height="28">{sign}</svg>
              {name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
