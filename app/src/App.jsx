import { useEffect, useState } from "react";
import Homepage from "./component/Homepage";
import SharedView from "./component/SharedView";
import { readShareHash } from "./resume/share";

const shareFromHash = () => (typeof window === "undefined" ? null : readShareHash(window.location.hash));

function App() {
  // A share link (#r=...) opens read-only; the fragment never reaches a server.
  const [payload, setPayload] = useState(shareFromHash);
  useEffect(() => {
    const onHash = () => setPayload(shareFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const leave = () => {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setPayload(null);
  };
  if (payload !== null) return <SharedView payload={payload} onDone={leave} />;
  return <Homepage />;
}

export default App;
