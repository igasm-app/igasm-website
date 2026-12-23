// 3 months: the nights leave the calendar and close into the ring. By cycle there is a pattern; the same nights by
// weekday have none, and the page says so. Both sentences are true of the example's own numbers (lib/example.js).
import { useEffect, useRef } from "react";
import Choice from "../parts/Choice.jsx";
import { touch } from "../lights/stage.js";
import { hand } from "../lights/hand.js";
import { CYCLE, NIGHTS, TODAY, WEEKDAYS, WORDS, nightsFor, phaseWord, weekdayOf, wordsOn } from "../lib/example.js";
import { get, set, useVisit } from "../lib/store.js";

const angleAt = (el, e) => {
  const b = el.getBoundingClientRect();
  const x = e.clientX - b.left - b.width / 2;
  const y = e.clientY - b.top - b.height / 2;
  const t = Math.atan2(x, -y) / (Math.PI * 2);
  return { at: (t + 1) % 1, r: Math.hypot(x, y) / (b.width / 2) };
};

function Words() {
  const sort = useVisit((s) => s.sort);
  const day = useVisit((s) => s.day);
  const kept = useVisit((s) => s.kept) || 4;
  if (sort === "weekday") {
    const wd = day ? day - 1 : null;
    const nights = wd == null ? [] : nightsFor(new Date(), kept).filter((n) => n.weekday === wd);
    return (
      <div className="in week">
        <p className="name">{wd == null ? "Any day" : WEEKDAYS[wd]}</p>
        <p className="what">{wd == null ? "of the week" : nights.map((n) => WORDS[n.rating]).join(", ")}</p>
      </div>
    );
  }
  const d = day ?? TODAY;
  return (
    <div className="in">
      <p className="of">Day</p>
      <p className="num">{d}</p>
      <p className="phase">{phaseWord(d)}</p>
      <p className="what">{wordsOn(d, kept) || "Nothing kept"}</p>
    </div>
  );
}

export default function Ring() {
  const sort = useVisit((s) => s.sort);
  const day = useVisit((s) => s.day);
  const kept = useVisit((s) => s.kept) || 4;
  const el = useRef(null);
  const back = useRef(0);
  const drag = useRef(false);

  const L = sort === "weekday" ? 7 : CYCLE;
  const put = (at) => {
    const n = get().sort === "weekday" ? 7 : CYCLE;
    touch.angle = at;
    set({ day: (Math.round(at * n) % n) + 1 });
    hand.stage?.wake();
  };
  const go = (wait) => {
    clearTimeout(back.current);
    touch.angle = null;
    hand.stage?.wake();
    back.current = setTimeout(() => set({ day: null }), wait);
  };
  useEffect(() => () => clearTimeout(back.current), []);

  const down = (e) => {
    const { at, r } = angleAt(el.current, e);
    if (r < 0.42) return;
    clearTimeout(back.current);
    drag.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    put(at);
  };
  const move = (e) => {
    const { at, r } = angleAt(el.current, e);
    if (!drag.current && (e.pointerType !== "mouse" || r < 0.72 || r > 1.36)) {
      if (e.pointerType === "mouse" && touch.angle != null) go(500);
      return;
    }
    clearTimeout(back.current);
    put(at);
  };
  const up = () => {
    drag.current = false;
    go(1200);
  };
  const key = (e) => {
    const now = day ?? (sort === "weekday" ? weekdayOf(new Date()) + 1 : TODAY);
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 7, PageDown: -7 }[e.key];
    let to = null;
    if (step) to = ((now - 1 + step + L * 2) % L) + 1;
    if (e.key === "Home") to = 1;
    if (e.key === "End") to = L;
    if (to == null) return;
    e.preventDefault();
    clearTimeout(back.current);
    touch.angle = null;
    set({ day: to });
  };

  const now = day ?? (sort === "weekday" ? null : TODAY);
  const said = sort === "weekday" ? (now ? WEEKDAYS[now - 1] : "Any day of the week") : `Day ${now}. ${phaseWord(now)}. ${wordsOn(now, kept) || "Nothing kept"}`;

  return (
    <section className="months" aria-labelledby="months">
      <h2 id="months" className="span span-months">
        3 months
      </h2>
      <div className="by">
        <Choice
          legend="Sort the nights"
          name="sort"
          options={[
            ["cycle", "By cycle"],
            ["weekday", "By weekday"],
          ]}
          value={sort}
          onPick={(k) => set({ sort: k, chose: true, day: null })}
          thread="sort"
          lift={-1}
          className="pairs"
        />
      </div>
      <div
        ref={el}
        className="ring"
        data-a="ring"
        role="slider"
        tabIndex={0}
        aria-label="The ring of nights. Move round it day by day"
        aria-valuemin={1}
        aria-valuemax={L}
        aria-valuenow={now ?? 1}
        aria-valuetext={said}
        onKeyDown={key}
        onBlur={() => go(0)}
      >
        <Words />
        <span className="pad" aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => !drag.current && touch.angle != null && go(500)} />
      </div>
      <p className={sort === "cycle" ? "say one now" : "say one"}>Your desire has tended to be higher mid-cycle.</p>
      <div className={sort === "weekday" ? "other now" : "other"}>
        <p className="say" data-a="sortLine">
          About the same every day of the week.
        </p>
        <p className="then">When there is no clear pattern, it says so.</p>
      </div>
      <p className="small">An example: three months of nights. Go round the ring to read each day. Without periods, the ring is simply your last 28 nights.</p>
    </section>
  );
}
export { NIGHTS };
