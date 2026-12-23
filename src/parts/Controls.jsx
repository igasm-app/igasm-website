// Top right, on every scene. Hide is the app's own: words and lights go at once, the gradient stays, and one button in
// the same place brings them back. Still stops everything that moves (WCAG 2.2.2).
import { useEffect, useRef } from "react";
import { set, useVisit } from "../lib/store.js";

export default function Controls() {
  const hidden = useVisit((s) => s.hidden);
  const still = useVisit((s) => s.still);
  const hide = useRef(null);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("is-hidden", hidden);
    const name = document.title;
    if (hidden) {
      document.title = "Untitled";
      hide.current?.focus({ preventScroll: true });
    }
    return () => {
      if (hidden) document.title = name;
    };
  }, [hidden]);
  useEffect(() => {
    document.documentElement.classList.toggle("is-still", still);
  }, [still]);
  return (
    <div className="controls" role="group" aria-label="This page">
      {!hidden && (
        <button type="button" className={still ? "still on" : "still"} aria-pressed={still} onClick={() => set({ still: !still })}>
          Still
        </button>
      )}
      <button ref={hide} type="button" className="hide" onClick={() => set({ hidden: !hidden })}>
        {hidden ? "Show" : "Hide"}
      </button>
    </div>
  );
}
