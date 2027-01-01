// The foot of the page: where the papers are, who made it, and the hand that holds the moving picture still (WCAG 2.2.2).
import { set, useVisit } from "../lib/store.js";

export default function Foot() {
  const still = useVisit((s) => s.still);
  return (
    <footer className="foot">
      <nav aria-label="igasm">
        <a href="/privacy/">Privacy</a>
        <a href="/terms/">Terms</a>
        <a href="/support/">Help</a>
        <a href="/learn/">Learn</a>
        <a href="/delete/">Delete my data</a>
      </nav>
      <p>
        <span>igasm is made by Venex Labs.</span> <span>For adults, 18 and over.</span>
        <button type="button" className="holds" aria-pressed={still} aria-label="Hold the moving picture still" onClick={() => set({ still: !still })}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            {still ? <path d="M5 3.200v9.600L12.6 8Z" /> : <path d="M4.4 3.200h2.300v9.600H4.400zM9.3 3.200h2.300v9.600H9.300z" />}
          </svg>
        </button>
      </p>
    </footer>
  );
}
