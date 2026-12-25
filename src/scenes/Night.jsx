// 23:41 and 00:20: one night, kept by one person and then by two. On a wide screen it is one clock that stays while the
// page is pulled up and its minutes run; on a phone the second time has a clock of its own and nothing is pinned.
import { useEffect, useRef, useState } from "react";
import Choice from "../parts/Choice.jsx";
import { hand } from "../lights/hand.js";
import { WORDS } from "../lib/example.js";
import { reach } from "../lib/reach.js";
import { get, set, useVisit } from "../lib/store.js";

const FIVE = WORDS.slice(1).map((w, i) => [i + 1, w]);
const RAISE = 1900;
const HOLD = 1100;

function Face({ name, time, label, children }) {
  return (
    <div className={`clock clock-${name}`}>
      <h2 className="face" data-face={name}>
        <span className="sr">{label}</span>
        <span className="hh" aria-hidden="true" suppressHydrationWarning>
          {time.slice(0, 2)}
        </span>
        <span className="colon" aria-hidden="true">
          <i data-a={`${name}.up`} />
          <i data-a={`${name}.low`} />
        </span>
        <span className="mm" aria-hidden="true" suppressHydrationWarning>
          {time.slice(3)}
        </span>
      </h2>
      {children}
    </div>
  );
}

/** Press the lower light and it rises through the five words; let go to keep the night there. A tap goes one word up. */
function Raise() {
  const kept = useVisit((s) => s.kept);
  const press = useRef(null);
  const end = (keep) => {
    const p = press.current;
    if (!p) return;
    press.current = null;
    cancelAnimationFrame(p.raf);
    const held = performance.now() - p.at;
    if (!keep) return set({ raised: 0 });
    const word = held < 260 ? (get().kept ? (get().kept % 5) + 1 : 3) : p.word;
    set({ raised: 0, kept: word });
  };
  const start = (e) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = { at: performance.now(), word: 1, raf: 0 };
    press.current = p;
    const rise = () => {
      const x = Math.min(1, Math.max(0, performance.now() - p.at - 160) / RAISE);
      p.word = Math.min(5, 1 + Math.floor(x * 5));
      set({ raised: Math.max(0.001, x) });
      if (press.current === p) p.raf = requestAnimationFrame(rise);
    };
    p.raf = requestAnimationFrame(rise);
  };
  useEffect(() => () => cancelAnimationFrame(press.current?.raf), []);
  return (
    <span
      className="touch low"
      data-kept={kept || undefined}
      aria-hidden="true"
      onPointerDown={start}
      onPointerUp={() => end(true)}
      onPointerCancel={() => end(false)}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
}

/** Hold the two lights: they slide across each other, and both sides open. The words under the clock do the same. */
function Pair() {
  const opened = useVisit((s) => s.opened);
  const press = useRef(0);
  const open = () => set({ opened: true });
  const start = (e) => {
    if (e.button || get().opened) return;
    const stage = hand.stage;
    if (!stage || stage.calm()) return open();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const at = performance.now();
    stage.go("held", 1, HOLD, (x) => x);
    const wait = () => {
      if (stage.value("held") >= 0.995) {
        press.current = 0;
        return open();
      }
      if (performance.now() - at < HOLD * 4) press.current = requestAnimationFrame(wait);
    };
    press.current = requestAnimationFrame(wait);
  };
  const end = () => {
    if (!press.current) return;
    cancelAnimationFrame(press.current);
    press.current = 0;
    if (!get().opened) hand.stage?.go("held", 0, 460);
  };
  return (
    <span
      className={opened ? "touch pair open" : "touch pair"}
      aria-hidden="true"
      onPointerDown={start}
      onPointerUp={end}
      onPointerCancel={end}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
}

export default function Night() {
  const kept = useVisit((s) => s.kept);
  const raised = useVisit((s) => (s.raised ? Math.min(5, 1 + Math.floor(s.raised * 5)) : 0));
  const opened = useVisit((s) => s.opened);
  const at = useVisit((s) => s.part);
  const night = useRef(null);
  const [wide, setWide] = useState(false);
  // written into the page both sides stand open, so nothing is lost where no script runs
  const [alive, setAlive] = useState(false);

  // someone who comes by keyboard is taken to the half of the night they have reached
  useEffect(() => {
    const el = night.current;
    const pinned = () => getComputedStyle(el.querySelector(".stage")).position === "sticky";
    const check = () => setWide(pinned());
    setAlive(true);
    check();
    window.addEventListener("resize", check);
    const turn = (e) => {
      if (!pinned() || !e.target.matches(":focus-visible")) return;
      const b = e.target.closest("[data-part-of]")?.dataset.partOf || "a";
      const top = el.getBoundingClientRect().top + window.scrollY;
      const far = el.offsetHeight - window.innerHeight;
      const x = (window.scrollY - top) / far;
      if (b === "b" ? x > 0.64 && x <= 1 : x >= 0 && x < 0.18) return;
      window.scrollTo({ top: top + far * (b === "b" ? 0.8 : 0.01), behavior: "instant" });
    };
    el.addEventListener("focusin", turn);
    const stop = reach(el, (t) => !pinned() && el.querySelector(`.clock-${t.closest("[data-part-of]")?.dataset.partOf || "a"}`), 0.36);
    return () => {
      stop();
      el.removeEventListener("focusin", turn);
      window.removeEventListener("resize", check);
    };
  }, []);

  return (
    <section className="night" ref={night} data-at={at} aria-label="One night">
      <div className="stage">
        <Face name="a" time="23:41" label="23:41">
          <Raise />
          {wide && <Pair />}
        </Face>
        <div className="part part-a" data-part-of="a">
          <p className="say" aria-live="polite">
            {kept ? "Kept." : "How was it?"}
          </p>
          <p className="then">
            <span>{kept ? "Add who was there, or a note." : "Hold the lower light and let go, or touch a word."}</span> <span>{kept ? "Or nothing: it can stay one word." : "That is all it takes to keep a night."}</span>
          </p>
          <Choice legend="How was it?" name="how" options={FIVE} value={raised || kept} onPick={(k) => set({ kept: k })} thread="how" lift={-3} className="five" />
        </div>
        <Face name="b" time="00:20" label="00:20">
          {!wide && <Pair />}
        </Face>
        <div className={opened ? "part part-b opened" : "part part-b"} data-part-of="b">
          {wide && <h2 className="sr">00:20</h2>}
          <div className="two">
            <p className="say">Some nights belong to two people.</p>
            <p className="then">
              Sam keeps their side on their own phone. Neither side opens until both are kept.
            </p>
            <button type="button" className="then hold" disabled={opened} onClick={() => set({ opened: true })}>
              Hold the two lights.<span className="sr"> Both sides open.</span>
            </button>
          </div>
          <div className="sides" aria-live="polite">
            {(opened || !alive) && (
              <>
                <p className="side mine">
                  <span>You</span> Tired, but close.
                </p>
                <p className="side theirs">
                  <span>Sam</span> You laughed at the worst moment. Perfect.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
