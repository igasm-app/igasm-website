// 1 month: the app's own Calendar on real dates, five weeks that end with this one, so it is a full page on any day.
import { useEffect, useState } from "react";
import { PERIOD, TODAY, monthOf, nightsFor, strengthOf } from "../lib/example.js";

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const BLANK = Array.from({ length: 35 }, (_, i) => ({ i, ago: i - 100, num: "" }));

export default function Month() {
  const [days, setDays] = useState(BLANK);
  const [nights, setNights] = useState(new Map());
  useEffect(() => {
    const now = new Date();
    setDays(monthOf(now));
    setNights(new Map(nightsFor(now).map((n) => [n.ago, strengthOf(n.rating)])));
  }, []);
  const kept = days.filter((d) => nights.has(d.ago)).length;
  return (
    <section className="month" aria-labelledby="month">
      <h2 id="month" className="span span-month">
        1 month
      </h2>
      <div className="words">
        <p className="say">Your nights and your cycle, on one calendar.</p>
        <p className="then">
          <span>Each kept night is a small light round its date, as strong as it felt.</span> <span>The red line is a period.</span>
        </p>
      </div>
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
          <span key={d.i} data-ago={d.ago} style={nights.has(d.ago) ? { "--s": nights.get(d.ago) } : undefined} className={d.ago < 0 ? "day ahead" : `day${nights.has(d.ago) ? " lit" : ""}${d.ago < TODAY && d.ago >= TODAY - PERIOD ? " flow" : ""}`}>
            {d.num}
          </span>
        ))}
      </div>
      <p className="small">An example month: yours starts empty.</p>
    </section>
  );
}
