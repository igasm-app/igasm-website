// igasm.in, "Under the covers": one bed, one sheet, one thing under it. From back to front: the founder's moving gradient,
// the phone, the cloth, the words. Above the hem is what it is about, below it on the cloth stand the words. These are all
// the words there are; the cloth is in bed/.
import Foot from "./parts/Foot.jsx";
import Hide from "./parts/Hide.jsx";
import Phone from "./parts/Phone.jsx";
import Show from "./parts/Show.jsx";
import Wordmark from "./parts/Wordmark.jsx";

/** One sentence on the cloth. `seen`: what the phone shows meanwhile, for whoever cannot see it. */
function Scene({ name, id, line, small, seen }) {
  return (
    <section className={`scene ${name}`} id={id} data-scene={name} aria-labelledby={`${name}-line`}>
      <div className="words">
        <h2 className="line" id={`${name}-line`}>
          {line.map((part) => (
            <span key={part}>{part} </span>
          ))}
        </h2>
        {small && <p className="small">{small}</p>}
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
            small="A private journal of your intimacy and your cycle. For iPhone, soon."
            seen="A phone lies in the bed. On it, the first page of igasm: a dark ring with light behind it, and the day of the cycle."
          />
          <Scene
            name="keep"
            line={["Two touches,", "and the night is kept."]}
            seen="On the phone: Who was there? How was it? One touch on Great, and it says: Kept for last night."
          />
          <Scene name="night" line={["What you like.", "With whom. When."]} seen="On the phone: one night, two lights under one sheet, and a few words about it." />
          <Scene name="cycle" line={["Or is it just", "your cycle?"]} seen="On the phone: You tend to want it more in the middle of your cycle." />
        </div>
        <Scene name="door" line={["Somebody", "at the door?"]} small="Hidden in one touch. No ads, no trackers. Erased when you say so." />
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
