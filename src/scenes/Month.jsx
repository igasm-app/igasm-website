// 1 month: the app's own Calendar on real dates, five weeks that end with this one, so it is a full page on any day.
import { useEffect, useState } from "react";
import { monthOf, nightsFor, PERIOD, TODAY } from "../lib/example.js";

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const BLANK = Array.from({ length: 35 }, (_, i) => ({ i, ago: i - 100, num: "" }));

export default function Month() {
  const [days, setDays] = useState(BLANK);
  const [nights, setNights] = useState(new Set());
  useEffect(() => {
    const now = new Date();
    setDays(monthOf(now));
    setNights(new Set(nightsFor(now).map((n) => n.ago)));
  }, []);
  const kept = days.filter((d) => nights.has(d.ago)).length;
  return (
    <section className="month" aria-labelledby="month">
      <h2 id="month" className="span span-month">
        1 month
      </h2>
      <div
        className="grid"
        data-a="grid"
        role="img"
        aria-label={`An example month, five weeks ending with this one. ${kept || "Some"} nights are kept, each a small light round its date. The ${PERIOD} days of the period are one red line under them.`}
      >
        {LETTERS.map((l, i) => (
          <span key={i} className="wd">
            {l}
          </span>
        ))}
        {days.map((d) => (
          <span key={d.i} data-ago={d.ago} className={d.ago < 0 ? "day ahead" : nights.has(d.ago) ? "day lit" : "day"}>
            {d.num}
          </span>
        ))}
      </div>
      <div className="words">
        <p className="say">Your nights and your cycle, on one calendar.</p>
        <p className="then">Each kept night is a small light round its date, as strong as it felt. The red line is a period.</p>
        <p className="small">An example month: yours starts empty.</p>
      </div>
    </section>
  );
}
export { TODAY };
