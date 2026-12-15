// Registers the offline service worker (public build only) and reports when a
// new version is waiting. See the versioning plan in
// docs/plans/2026-12-07-competitor-scan.md.

// Only a production build, over https or on "localhost" (vite preview), and
// never when the CLI hands a file over: the engine serves the app on
// 127.0.0.1 and prints it, and must not be affected by a cache.
export function shouldRegister({ prod, location, handoff, hasWorker }) {
  if (!prod || !hasWorker || handoff) return false;
  return location.protocol === "https:" || location.hostname === "localhost";
}

// onUpdate(apply) is called when a new version is installed and waiting;
// apply() activates it and the page reloads once it has taken over.
export function registerWorker({ onUpdate, container = navigator.serviceWorker, reload = () => window.location.reload() }) {
  let reloading = false;
  const hadController = Boolean(container.controller);
  container.addEventListener("controllerchange", () => {
    // The first install takes control of nothing (no clients.claim surprise on
    // a fresh visit needs a reload); only reload when replacing a version.
    if (!hadController || reloading) return;
    reloading = true;
    reload();
  });
  const offer = (worker) => onUpdate(() => worker.postMessage({ type: "SKIP_WAITING" }));
  return container.register("./sw.js").then((registration) => {
    if (registration.waiting && container.controller) offer(registration.waiting);
    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && container.controller) offer(worker);
      });
    });
    // Look for a new release when the tab comes back into view.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") registration.update().catch(() => {});
    });
    return registration;
  });
}
