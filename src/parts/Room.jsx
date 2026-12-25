// The room every scene stands in: the founder's moving gradient, exactly as it is (components/Background.jsx), and the
// hand that can hold it still. Loaded after the first screen has been painted.
import { useEffect, useState } from "react";
import Background from "../components/Background.jsx";
import { hold, holdAt, letGo, ready } from "../room.js";
import { useVisit } from "../lib/store.js";

/** The moment Reduce Motion shows (seconds in): the light lying in one long bowl, on a phone and on a desk. */
const STILL_AT = 9;

export default function Room() {
  const still = useVisit((s) => s.still);
  const [up, setUp] = useState(false);
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let frames = 0;
    // a few frames after the scene exists, so what fades in is the gradient and never an empty canvas
    const wait = () => {
      if (ready() && ++frames > 3) {
        if (calm.matches) holdAt(STILL_AT);
        setUp(true);
      } else raf = requestAnimationFrame(wait);
    };
    raf = requestAnimationFrame(wait);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    if (!up || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (still) hold();
    else letGo();
  }, [still, up]);
  return (
    <div className={up ? "room up" : "room"} aria-hidden="true">
      <Background />
    </div>
  );
}
