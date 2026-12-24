// Who can see a year of nights? One drawing: the phone holds everything, a thread of light runs to the copy on our
// servers, and none runs to anyone else. Every line was checked against the app's code (README, "What the page claims"):
// if the app changes, this scene changes.
import AppScreen from "../parts/AppScreen.jsx";
import { set } from "../lib/store.js";

export default function Who() {
  return (
    <section className="who" aria-labelledby="who">
      <h2 id="who" className="ask-who">
        Who can see a year of nights?
      </h2>
      <div className="yours">
        <h3>Your phone</h3>
        <p className="plain">Your patterns are worked out here, on your own phone.</p>
      </div>
      <AppScreen />
      <div className="others">
        <div className="ours">
          <i className="copy" data-a="servers" />
          <div>
            <h3>Our servers</h3>
            <p className="plain">They keep the copy, and they can read it. We would rather say so.</p>
          </div>
        </div>
        <ul className="none" aria-label="Nothing goes to these">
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
        <p className="plain nothing" aria-hidden="true">
          Nothing goes to these.
        </p>
      </div>
      <div className="yours-too">
        <div>
          <p className="say">Take it all with you, or hold one button and erase everything.</p>
        </div>
        <div>
          <p className="say">
            If someone walks in, press{" "}
            <button type="button" className="inline" onClick={() => set({ hidden: true })}>
              Hide
            </button>
            .
          </p>
          <p className="then">The app has the same button. This page keeps the same promises: no cookies, no trackers.</p>
        </div>
      </div>
    </section>
  );
}
