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
// apply() activates it and reloads THIS tab once it has taken over. Other tabs
// are not reloaded (typing, an open dialog or an undo would be lost): they keep
// their own build, and each is offered a plain Reload when it finds that
// another tab swapped the version. The worker keeps the files of the version
// it replaced, so those tabs can still load their own lazy parts meanwhile.
export function registerWorker({ onUpdate, container = navigator.serviceWorker, reload = () => window.location.reload(), now = () => Date.now() }) {
  let applying = false;
  let reloading = false;
  let hadController = Boolean(container.controller);
  const reloadOnce = () => {
    if (reloading) return;
    reloading = true;
    reload();
  };
  container.addEventListener("controllerchange", () => {
    // This tab asked for the new version: reload it, whether or not it had a worker when it opened.
    if (applying) return reloadOnce();
    // The first install claiming a tab that had none: nothing was replaced.
    if (!hadController) {
      hadController = true;
      return;
    }
    // Another tab took the new version over. This tab stays as it is until its person says so.
    onUpdate(reloadOnce);
  });
  const offer = (worker) =>
    onUpdate(() => {
      applying = true;
      worker.postMessage({ type: "SKIP_WAITING" });
    });
  return container.register("./sw.js").then((registration) => {
    if (registration.waiting && container.controller) offer(registration.waiting);
    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && container.controller) offer(worker);
      });
    });
    // Look for a new release when the tab comes back into view, at most once a minute
    // (a version that cannot install is not fetched again on every focus).
    let last = now();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible" || now() - last < 60_000) return;
      last = now();
      registration.update().catch(() => {});
    });
    return registration;
  });
}
