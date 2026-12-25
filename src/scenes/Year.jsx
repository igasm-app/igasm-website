// 1 year: thirteen low horizons, this month in front and the same month a year ago at the back, a light wherever a night
// was kept. Tonight and a year ago tonight stand on the same date, one behind the other.
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { alongYear } from "../lights/stage.js";
import { reach } from "../lib/reach.js";
import { set, useVisit } from "../lib/store.js";

const Horizons = lazy(() => import("../parts/Horizons.jsx"));

export default function Year() {
  const note = useVisit((s) => s.note);
  const plain = useVisit((s) => s.plain);
  const [at, setAt] = useState({ u: 0.7, from: "", to: "" });
  useEffect(() => {
    const d = new Date();
    const name = (y) => `${d.toLocaleDateString("en-GB", { month: "long" })} ${y}`;
    setAt({ u: alongYear(d.getDate()), from: name(d.getFullYear() - 1), to: name(d.getFullYear()) });
  }, []);
  const land = useRef(null);
  useEffect(() => reach(land.current, () => land.current, 0.56), []);
  const side = at.u > 0.5 ? "left" : "right";
  return (
    <section className={side === "right" ? "year early" : "year"} aria-labelledby="year">
      <h2 id="year" className="span span-year">
        1 year
      </h2>
      <div ref={land} className={`land ${side}`} data-a="year" style={{ "--u": at.u }}>
        {plain && (
          <Suspense fallback={null}>
            <Horizons />
          </Suspense>
        )}
        <p className="sr">Thirteen months as low horizons, one behind the other, with a light wherever a night was kept.</p>
        <div className="then-a-year">
          <button type="button" className="say" aria-expanded={note} aria-controls="year-note" onClick={() => set({ note: !note })}>
            A year ago tonight.
          </button>
          <p id="year-note" className="note" hidden={!note}>
            The weekend away. The sea was loud all night.
          </p>
        </div>
        <p className="tonight" aria-hidden="true">
          Tonight.
        </p>
        <p className="mark old" aria-hidden="true" suppressHydrationWarning>
          {at.from}
        </p>
        <p className="mark new" aria-hidden="true" suppressHydrationWarning>
          {at.to}
        </p>
      </div>
      <p className="small">An example year. A night you kept comes back when you look for it, in your own words.</p>
    </section>
  );
}
