// HIDE, the app's own trick: one touch, or Escape, and the covers are over the whole page, and the tab is a page of notes.
// A pull, a touch here, or Escape brings everything back. What the covers do is in bed/stage.js.
import { useEffect } from "react";
import { get, set, useVisit } from "../lib/store.js";

const PLAIN = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='6' y='3' width='20' height='26' rx='3' fill='%23f4f1ea'/%3E%3Cpath d='M10 10h12M10 15h12M10 20h8' stroke='%239a958c' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E";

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
  useEffect(() => {
    if (!hidden) return undefined;
    const root = document.documentElement;
    const main = document.querySelector("main");
    const title = document.title;
    const icons = [...document.querySelectorAll("link[rel='icon']")].map((el) => [el, el.getAttribute("href"), el.getAttribute("type")]);
    root.classList.add("is-hidden");
    document.title = "Notes";
    for (const [el] of icons) {
      el.setAttribute("type", "image/svg+xml");
      el.setAttribute("href", PLAIN);
    }
    const had = main.contains(document.activeElement) ? document.activeElement : null;
    had?.blur();
    main.inert = true;
    return () => {
      root.classList.remove("is-hidden");
      document.title = title;
      for (const [el, href, type] of icons) {
        if (type) el.setAttribute("type", type);
        else el.removeAttribute("type");
        el.setAttribute("href", href);
      }
      main.inert = false;
      had?.focus({ preventScroll: true });
    };
  }, [hidden]);
  return (
    <button type="button" className="hide" aria-label={hidden ? "Show" : "Hide"} aria-keyshortcuts="Escape" onClick={() => set({ hidden: !hidden })}>
      <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
        <path className="lid" d="M3.2 14.2C5.9 9.6 9.7 7.3 14 7.3s8.1 2.3 10.8 6.9c-2.7 4.5-6.5 6.7-10.8 6.7S5.9 18.7 3.2 14.2Z" />
        <circle className="iris" cx="14" cy="14.1" r="3.7" />
        <path className="shut" d="M5.4 5.2 22.8 23.2" />
      </svg>
    </button>
  );
}
