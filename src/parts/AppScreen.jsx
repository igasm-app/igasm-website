// THE APP'S HOME, on this page. A faithful drawing for now: the words are HTML, the ring is drawn by the page's own light
// at [data-a="homeRing"], every number comes from the app's own layout (402 by 874 points, bench/home1). When a real
// capture exists, pass it as `capture` and it takes the whole screen: <AppScreen capture={{ src, width, height, alt }} />.
import { useEffect, useState } from "react";
import { longDate } from "../lib/example.js";

const TABS = [
  ["Home", <path key="p" d="M12 4.6a7.4 7.4 0 1 0 0 14.8 7.4 7.4 0 0 0 0-14.8Zm0 13.1v0" />],
  ["Calendar", <path key="p" d="M6.6 5.6h10.8a2 2 0 0 1 2 2v9.8a2 2 0 0 1-2 2H6.6a2 2 0 0 1-2-2V7.600a2 2 0 0 1 2-2ZM4.600 9.800h14.800M8.400 3.800v3M15.600 3.800v3" />],
  ["Together", <path key="p" d="M9.300 7a5.200 5.200 0 1 0 0 10.400A5.200 5.200 0 0 0 9.300 7Zm3.200 1.100a5.200 5.200 0 1 1 0 8.200" />],
  ["Insights", <path key="p" d="M3.800 16.800c3.900 0 4.900-9.200 8.200-9.200s4.300 9.200 8.200 9.200M3.800 19.600h16.400" />],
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
              <svg viewBox="0 0 24 24" width="24" height="24">{sign}</svg>
              {name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
