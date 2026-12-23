// The first screen, written into index.html when the site is built (vite.config.js), so the words are there before any
// script is.
import { renderToString } from "react-dom/server";
import App from "./App.jsx";

export const render = () => renderToString(<App />);
