import React, { useState } from "react";
import { movedNotice } from "../move";

// One line, on the visit that brought resumes over from Shortlist's old
// address (move.js). Nothing to do; it can be closed, and doesn't come back.
function MovedNotice() {
  const [text, setText] = useState(movedNotice);
  if (!text) return null;
  return (
    <p className="moved-notice" role="status">
      <span>{text}</span>
      <button type="button" className="btn btn-ghost" onClick={() => setText(null)} aria-label="Close">
        ×
      </button>
    </p>
  );
}

export default MovedNotice;
