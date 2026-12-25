import React from "react";
import { createRoot } from "react-dom/client";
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
import "./ui/toast.css";
import App from "./App";
import { consumeHandoff } from "./resume/library";
import { hasMoveToTake } from "./moveState";
import UpdatePrompt from "./offline/UpdatePrompt";
import { registerWorker, shouldRegister } from "./offline/register";
import { installStorageFallback } from "./ui/safety/storage";
import { startTheme } from "./ui/theme";
import { startRoute } from "./ui/start";

// A browser that blocks storage still gets a working editor, on memory (the page says so).
const { blocked } = installStorageFallback();

// GleamCV's one home is this address; the two earlier addresses only
// forward to it (app/forward/). Resumes that they sent are added before the editor shows;
// move.js loads only for a visit that has a move to take in.
async function route() {
  try {
    if (hasMoveToTake()) await (await import("./move")).takeMove();
  } catch {
    // No storage (a locked-down browser): carry on without.
  }
  return false;
}

route().then((leaving) => {
  if (leaving) return;
  // A resume handed over by `gleamcv open` (see library.js). Runs
  // before the first render, outside StrictMode, so it imports exactly once.
  if (window.__SHORTLIST_IMPORT__) {
    try {
      consumeHandoff(window.__SHORTLIST_IMPORT__);
    } catch (error) {
      console.error(`GleamCV couldn't open that file: ${error.message}`);
    }
  }
  // Nothing saved on a first visit: the landing page. Otherwise the editor.
  const start = startRoute();
  if (start.to === "landing") {
    window.location.replace(start.url);
    return;
  }
  startTheme();
  const initial = { view: start.to };
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <App initial={initial} blocked={blocked} />
    </React.StrictMode>
  );
});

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
