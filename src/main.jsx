import { Suspense, lazy, startTransition, useEffect } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App.jsx";
import Safe from "./parts/Safe.jsx";
import { startStage } from "./lights/stage.js";
import { hand } from "./lights/hand.js";
import { startVeil } from "./parts/veil.js";
import "./type.css";
import "./wordmark.css";
import "./room.css";
import "./page.css";

// The lights come on once the words stand where they will stand: after React has taken the page over and the face is in.
const lights = () => {
  hand.stage?.end();
  hand.stage = startStage(document.querySelector(".sky"), { restart: lights, lost: () => (hand.stage = null) });
  if (import.meta.env.DEV) window.__stage = hand.stage;
};
const begin = () => {
  (document.fonts?.ready ?? Promise.resolve()).then(() => {
    startVeil();
    lights();
  });
};
function Page() {
  useEffect(begin, []);
  return <App />;
}

// In a transition, so a slow phone can answer a finger while the page is being taken over.
const root = document.getElementById("root");
startTransition(() => {
  if (root.firstElementChild) hydrateRoot(root, <Page />);
  else createRoot(root).render(<Page />);
});

// The moving gradient is a large piece of code: it is asked for only after the first screen has been painted.
const Room = lazy(() => import("./parts/Room.jsx"));
const room = document.getElementById("room");
const enter = () =>
  createRoot(room).render(
    <Safe>
      <Suspense fallback={null}>
        <Room />
      </Suspense>
    </Safe>,
  );
if (document.hidden) enter(); // opened behind another page: nothing is painted here yet, so it is ready when it is looked at
else requestAnimationFrame(() => setTimeout(enter, 60));
