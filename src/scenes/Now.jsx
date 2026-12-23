// Now: the visitor's own time, both lights lit.
import { useEffect, useRef } from "react";
import Waitlist from "../parts/Waitlist.jsx";
import { useVisit } from "../lib/store.js";
import { hand } from "../lights/hand.js";

const parts = (d) => {
  // the visitor's own way of telling the time, without the am and pm
  const p = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).formatToParts(d);
  const h = p.find((x) => x.type === "hour")?.value ?? "";
  const m = p.find((x) => x.type === "minute")?.value ?? "";
  return [h, m];
};

export default function Now() {
  const face = useRef(null);
  const sent = useVisit((s) => s.sent);
  useEffect(() => {
    let timer = 0;
    const show = () => {
      const now = new Date();
      const [h, m] = parts(now);
      const el = face.current;
      if (!el) return;
      const hh = el.querySelector(".hh");
      const mm = el.querySelector(".mm");
      if (hh.textContent !== h) hh.textContent = h;
      if (mm.textContent !== m) mm.textContent = m;
      el.querySelector("time").textContent = `${h}:${m}`;
    };
    const beat = () => {
      show();
      const box = face.current?.getBoundingClientRect();
      const st = hand.stage;
      if (st && !st.calm() && !document.hidden && box && box.top < innerHeight && box.bottom > 0) {
        st.go("beat", 1, 150);
        setTimeout(() => st.go("beat", 0, 620), 170);
      }
      timer = setTimeout(beat, 1000 - (Date.now() % 1000));
    };
    beat();
    return () => clearTimeout(timer);
  }, []);
  return (
    <section className="now" aria-labelledby="now">
      <div className="clock clock-n">
        <h2 id="now" className="face" ref={face}>
          <span className="sr">
            Now, <time suppressHydrationWarning />
          </span>
          <span className="hh" aria-hidden="true" suppressHydrationWarning />
          <span className="colon" aria-hidden="true">
            <i data-a="n.up" />
            <i data-a="n.low" />
          </span>
          <span className="mm" aria-hidden="true" suppressHydrationWarning />
        </h2>
      </div>
      <div className="leave">
        <p className="then">{sent ? `Kept at ${sent}.` : "This is now, where you are."}</p>
        <p className="say">Leave a light on.</p>
        {!sent && <p className="then">Your invitation arrives before the door opens.</p>}
        <Waitlist source="join">
          <p className="small">Just your email, nothing else. Encrypted, never sold, and gone the moment you ask.</p>
        </Waitlist>
      </div>
    </section>
  );
}
