import React, { useEffect, useState } from "react";

// A small notice that a new version is ready. Nothing changes until the user
// presses Reload, so an edit in progress is never swapped out from under them.
// subscribe(callback) calls callback(apply) when a version is waiting and
// returns an unsubscribe function.
export default function UpdatePrompt({ subscribe }) {
  const [apply, setApply] = useState(null);
  useEffect(() => subscribe((next) => setApply(() => next)), [subscribe]);
  return (
    <div className="toast-region update-region" role="status" aria-live="polite">
      {apply && (
        <div className="toast update-toast">
          <span className="toast-text">A new version is ready.</span>
          <button type="button" className="toast-action" onClick={() => apply()}>
            Reload
          </button>
          <button type="button" className="toast-action" onClick={() => setApply(null)}>
            Later
          </button>
        </div>
      )}
    </div>
  );
}
