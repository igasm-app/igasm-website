// Who can see a year of nights? One drawing. Every line of it was checked against the app's code (see README, "What the
// page claims"): if the app changes, this scene changes.
import AppScreen from "../parts/AppScreen.jsx";
import { set } from "../lib/store.js";

export default function Who() {
  return (
    <section className="who" aria-labelledby="who">
      <h2 id="who" className="ask-who">
        Who can see a year of nights?
      </h2>
      <div className="drawing">
        <div className="yours">
          <h3>Your phone</h3>
          <p>Your patterns are worked out here.</p>
          <AppScreen />
          <i className="wire-from" data-a="wireFrom" />
        </div>
        <div className="ours">
          <i className="copy" data-a="servers" />
          <h3>Our servers</h3>
          <p>They keep the copy, and they can read it. We would rather say so.</p>
        </div>
        <div className="none">
          <ul>
            <li>
              <i data-a="ads" />
              Advertisers
            </li>
            <li>
              <i data-a="tools" />
              Analytics tools
            </li>
            <li>
              <i data-a="buyers" />
              Data buyers
            </li>
          </ul>
          <p>Nothing goes to these.</p>
        </div>
      </div>
      <div className="yours-too">
        <p className="say">Take it all with you, or hold one button and erase everything.</p>
        <p className="say">
          If someone walks in, press{" "}
          <button type="button" className="inline" onClick={() => set({ hidden: true })}>
            Hide
          </button>
          .
        </p>
        <p className="then">The app has the same button on every screen. This page keeps the same promises: no cookies, no trackers.</p>
      </div>
    </section>
  );
}
