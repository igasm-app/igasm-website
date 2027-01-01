// HIDE, the app's own trick: one touch, or Escape, and the covers are over the whole page, and the tab is a page of notes.
// A pull, a touch here, or Escape brings everything back. What the covers do is in bed/stage.js.
import { useEffect } from "react";
import { get, set, useVisit } from "../lib/store.js";
import { EYE, cover } from "./notes.js";

export default function Hide() {
  const hidden = useVisit((s) => s.hidden);
  useEffect(() => {
    const key = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return;
      set({ hidden: !get().hidden });
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  useEffect(() => (hidden ? cover([document.querySelector("main")]) : undefined), [hidden]);
  return (
    <button type="button" className="hide" aria-label={hidden ? "Show" : "Hide"} aria-keyshortcuts="Escape" onClick={() => set({ hidden: !hidden })}>
      <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
        <path className="lid" d={EYE.lid} />
        <circle className="iris" cx={EYE.iris[0]} cy={EYE.iris[1]} r={EYE.iris[2]} />
        <path className="shut" d={EYE.shut} />
      </svg>
    </button>
  );
}
