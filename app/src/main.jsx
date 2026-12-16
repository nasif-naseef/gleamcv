import React from "react";
import { createRoot } from "react-dom/client";
// UI faces for the three audience modes (Funnel, Geist, Public Sans), self-hosted.
import "./fonts/fonts.css";
// Resume fonts are bundled so the preview and the PDF match on every machine.
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/source-serif-4";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans/700.css";
import "@fontsource/ibm-plex-serif/400.css";
import "@fontsource/ibm-plex-serif/600.css";
import "@fontsource-variable/literata";
import "@fontsource-variable/eb-garamond";
import "@fontsource-variable/public-sans";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource-variable/libre-franklin";
import "@fontsource-variable/work-sans";
import "@fontsource-variable/archivo";
import "./styles/app.css";
import App from "./App";
import { consumeHandoff } from "./resume/library";
import { landingRoute, listenForMove } from "./move";
import UpdatePrompt from "./offline/UpdatePrompt";
import { registerWorker, shouldRegister } from "./offline/register";

// GitHub Pages is the landing page and the editor runs on Cloudflare (move.js):
// on GitHub Pages, a share link or a visit with no resumes here goes on from
// here. On Cloudflare, a tab opened to receive moved resumes asks for them.
let elsewhere = null;
try {
  elsewhere = landingRoute(window.location, window.localStorage);
  listenForMove();
} catch {
  // No storage (a locked-down browser): stay on this page.
}
if (elsewhere) window.location.replace(elsewhere);

// A resume handed over by `shortlist-resume open` (see library.js). Runs before
// the first render, outside StrictMode, so it imports exactly once.
if (window.__SHORTLIST_IMPORT__) {
  try {
    consumeHandoff(window.__SHORTLIST_IMPORT__);
  } catch (error) {
    console.error(`Shortlist couldn't open that file: ${error.message}`);
  }
}

if (!elsewhere) {
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

// Offline support: the public build only (see app/src/offline/register.js).
if (
  shouldRegister({
    prod: import.meta.env.PROD,
    location: window.location,
    handoff: Boolean(window.__SHORTLIST_IMPORT__),
    hasWorker: "serviceWorker" in navigator,
  })
) {
  const listeners = new Set();
  let waiting = null;
  const subscribe = (callback) => {
    listeners.add(callback);
    if (waiting) callback(waiting);
    return () => listeners.delete(callback);
  };
  const holder = document.createElement("div");
  document.body.append(holder);
  createRoot(holder).render(<UpdatePrompt subscribe={subscribe} />);
  window.addEventListener("load", () => {
    registerWorker({
      onUpdate: (apply) => {
        waiting = apply;
        listeners.forEach((callback) => callback(apply));
      },
    }).catch(() => {});
  });
}
