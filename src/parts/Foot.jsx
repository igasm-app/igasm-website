/* global __SAFETY__ -- true once content/safety.md is there (vite.config.js) */
export default function Foot() {
  return (
    <footer className="foot">
      <nav aria-label="igasm">
        <div>
          <a href="/desire/">How does your desire work?</a>
          <a href="/patterns/">How igasm decides a pattern is real</a>
        </div>
        <div>
          <a href="/support/">Support</a>
          {__SAFETY__ && <a href="/safety/">Safety</a>}
          <a href="https://www.instagram.com/igasmapp" target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <a href="mailto:admin@igasm.in">admin@igasm.in</a>
        </div>
        <div>
          <a href="/privacy/">Privacy</a>
          <a href="/terms/">Terms</a>
          <a href="/delete/">Delete your account</a>
          <a href="/privacy/health-data/">Consumer Health Data Privacy Policy</a>
        </div>
      </nav>
      <p>Informational wellness, never a diagnosis. For adults, 18 and over. igasm by Venex Labs, 2026.</p>
    </footer>
  );
}
