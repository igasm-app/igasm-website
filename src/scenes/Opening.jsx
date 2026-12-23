import Wordmark from "../parts/Wordmark.jsx";
import Waitlist from "../parts/Waitlist.jsx";

export default function Opening() {
  return (
    <section className="opening" id="top" aria-label="igasm">
      <Wordmark />
      <p className="first">Some nights are worth keeping.</p>
      <p className="about">A private journal of your intimacy and your cycle. For iPhone, soon.</p>
      <Waitlist source="hero">
        <p className="small">For adults, 18 and over.</p>
      </Waitlist>
    </section>
  );
}
