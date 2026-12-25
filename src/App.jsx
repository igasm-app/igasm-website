// igasm.in, the page called "23:41": scrolling is time passing. One night, kept by one person, then by two; a month, three
// months, a year; who can see it; and now. The words are here and in scenes/; the light is in lights/.
import Controls from "./parts/Controls.jsx";
import Foot from "./parts/Foot.jsx";
import Opening from "./scenes/Opening.jsx";
import Night from "./scenes/Night.jsx";
import Month from "./scenes/Month.jsx";
import Ring from "./scenes/Ring.jsx";
import Year from "./scenes/Year.jsx";
import Who from "./scenes/Who.jsx";
import Now from "./scenes/Now.jsx";

export default function App() {
  return (
    <>
      <div className="sky" aria-hidden="true" />
      <Controls />
      <main>
        <Opening />
        {/* the first screen shows itself once all of it has arrived: on a slow line nothing is painted half and then moved */}
        <style>{".opening{visibility:inherit}"}</style>
        <Night />
        <Month />
        <Ring />
        <Year />
        <Who />
        <Now />
      </main>
      <Foot />
    </>
  );
}
