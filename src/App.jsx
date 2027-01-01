// igasm.in, "Under the covers": one bed, one sheet, one thing under it. From back to front: the founder's moving gradient,
// the phone, the cloth, the words. Above the hem is what it is about, below it on the cloth stand the words. These are all
// the words there are; the cloth is in bed/.
import { Fragment } from "react";
import Foot from "./parts/Foot.jsx";
import Hide from "./parts/Hide.jsx";
import Phone from "./parts/Phone.jsx";
import Show from "./parts/Show.jsx";
import Wordmark from "./parts/Wordmark.jsx";

/** One sentence on the cloth. `line` and `small` break between their parts and not within one. `seen`: what the phone shows meanwhile, for whoever cannot see it. */
function Scene({ name, id, line, small, seen }) {
  return (
    <section className={`scene ${name}`} id={id} data-scene={name} aria-labelledby={`${name}-line`}>
      <div className="words">
        <h2 className="line" id={`${name}-line`}>
          {line.map((part) => (
            <span key={part}>{part} </span>
          ))}
        </h2>
        {small && (
          <p className="small">
            {small.map((part) => (
              <Fragment key={part}>
                <span>{part}</span>{" "}
              </Fragment>
            ))}
          </p>
        )}
        {seen && <p className="sr">{seen}</p>}
      </div>
    </section>
  );
}

export default function App() {
  return (
    <>
      <div className="sky" aria-hidden="true" />
      <div className="cloth" aria-hidden="true">
        <i className="laid" />
      </div>
      <i className="under-bar" aria-hidden="true" />
      <Hide />
      <main>
        <div className="bed">
          <Phone />
          <section className="first" data-scene="first">
            <Wordmark />
            <a className="go-on line" href="#look">
              Go on, look.
            </a>
          </section>
          <Scene
            name="look"
            id="look"
            line={["What did you expect?"]}
            small={["A private journal of your intimacy.", "For every gender, alone or together."]}
            seen="A phone lies in the bed. On it, the first page of igasm: a dark ring with light behind it, and the words: Friday, night."
          />
          <Scene
            name="keep"
            line={["Two touches,", "and the night is kept."]}
            seen="On the phone: Who was there? How was it? One touch on Great, a light flies into the ring, and it says: Kept."
          />
          <Scene name="night" line={["What you like.", "With whom. When."]} seen="On the phone: one night, two lights under one sheet, and a few words about it." />
          <Scene
            name="when"
            line={["Morning", "or night?"]}
            small={["It finds your patterns,", "with a cycle or without."]}
            seen="On the phone: Most of your moments come late at night."
          />
        </div>
        <Scene name="door" line={["Somebody", "at the door?"]} small={["Hidden in one touch.", "No ads, no trackers.", "Erased when you say so."]} />
        <section className="end" data-scene="end" aria-labelledby="end-line">
          <Wordmark as="p" small />
          <div className="ask-for">
            <h2 className="line" id="end-line">
              <span>Soon, </span>
              <span>on iPhone.</span>
            </h2>
            <Show />
          </div>
          <Foot />
        </section>
      </main>
    </>
  );
}
