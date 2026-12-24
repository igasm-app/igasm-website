import { Suspense, lazy } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App.jsx";
import Safe from "./parts/Safe.jsx";
import { startStage } from "./lights/stage.js";
import { hand } from "./lights/hand.js";
import { startVeil } from "./parts/veil.js";
import "./type.css";
import "./wordmark.css";
import "./page.css";

const root = document.getElementById("root");
if (root.firstElementChild) hydrateRoot(root, <App />);
else createRoot(root).render(<App />);

// The lights come on once the words stand where they will stand.
const lights = () => {
  const host = document.querySelector(".sky");
  if (!host) return requestAnimationFrame(lights);
  hand.stage?.end();
  hand.stage = startStage(host, { restart: lights });
};
requestAnimationFrame(() =>
  (document.fonts?.ready ?? Promise.resolve()).then(() => {
    startVeil();
    lights();
  }),
);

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
requestAnimationFrame(() => setTimeout(enter, 60));
