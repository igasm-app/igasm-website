import { startTransition, useEffect } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App.jsx";
import { startStage } from "./bed/stage.js";
import { listen } from "./lib/store.js";
import { startSky } from "./sky/sky.js";
import "./type.css";
import "./wordmark.css";
import "./parts/parts.css";
import "./page.css";

// The bed is made once the words stand where they will stand: after React has taken the page over and the face is in.
const begin = () => {
  (document.fonts?.ready ?? Promise.resolve()).then(() => {
    const stage = startStage();
    const sky = startSky({ rows: stage.sky, each: 15 });
    stage.onHem(sky.go);
    listen((s) => {
      document.documentElement.classList.toggle("is-still", s.still);
      sky.hold(s.still);
    });
    if (import.meta.env.DEV) window.__stage = stage;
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
