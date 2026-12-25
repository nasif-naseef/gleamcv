import { lazy, Suspense, useEffect, useState } from "react";
import { readShareHash } from "./resume/shareHash";
import LoadBoundary from "./ui/LoadBoundary";

// The editor and the read-only shared page are two separate pieces of code with
// their own styles, loaded only when they are needed: a share link (#r=...)
// opens the shared page, anything else the editor. The fragment never reaches a server.
const Editor = lazy(() => import("./ui/EditorRoot"));
const Shared = lazy(() => import("./ui/SharedRoute"));

// Nothing is on the page: public/early.js loads it again, or says so.
const notLoaded = () => window.dispatchEvent(new Event("gleamcv:not-loaded"));

const shareFromHash = () => (typeof window === "undefined" ? null : readShareHash(window.location.hash));

// `initial`: { view, params } for the editor (see ui/start.js). `blocked`: the
// browser would not keep anything, so the editor runs on memory (ui/safety).
function App({ initial, blocked = false, reload = () => window.location.reload() }) {
  const [payload, setPayload] = useState(shareFromHash);
  useEffect(() => {
    const onHash = () => {
      const next = shareFromHash();
      // Going between the shared page and the editor swaps whole pages (and their
      // styles), so it is a fresh load. A different link just opens.
      if ((next === null) !== (payload === null)) reload();
      else setPayload(next);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [payload, reload]);

  // Leaving the shared page: back to the editor, on its Start screen when nothing is saved yet.
  const leave = () => {
    window.history.replaceState(null, "", `${window.location.pathname}?start`);
    reload();
  };
  return (
    <LoadBoundary onFail={notLoaded}>
      <Suspense fallback={null}>
        {payload !== null ? <Shared payload={payload} onDone={leave} /> : <Editor initial={initial} blocked={blocked} />}
      </Suspense>
    </LoadBoundary>
  );
}

export default App;
