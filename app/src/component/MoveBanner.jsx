import React, { useState } from "react";
import { EDITOR_URL, LANDING_ORIGIN } from "../site";
import { startMove } from "../move";

const plural = (n, one, many) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

// On GitHub Pages, for someone who already has resumes saved here: the editor
// now runs at EDITOR_URL, and this moves their resumes there once (move.js).
function MoveBanner({ location = window.location }) {
  const [state, setState] = useState({ step: "idle" });
  if (location.origin !== LANDING_ORIGIN) return null;

  const move = () => {
    setState({ step: "moving" });
    startMove().then(
      (moved) => setState({ step: "done", moved }),
      (error) => setState({ step: "error", message: error.message })
    );
  };

  return (
    <section className="review move-banner" aria-labelledby="move-title" aria-live="polite">
      <div className="review-head">
        <h2 id="move-title">Shortlist's editor has a new address</h2>
        {state.step !== "done" && (
          <div className="review-all">
            <button type="button" className="btn btn-primary" onClick={move} disabled={state.step === "moving"}>
              {state.step === "moving" ? "Moving…" : state.step === "error" ? "Try again" : "Move my resumes"}
            </button>
          </div>
        )}
      </div>
      {state.step === "done" ? (
        <p className="review-hint">
          Moved {plural(state.moved.resumes, "resume", "resumes")}
          {state.moved.jobs ? ` and ${plural(state.moved.jobs, "application", "applications")}` : ""}. Shortlist opens at{" "}
          <a href={EDITOR_URL}>the new address</a> from now on. The copies here stay in this browser.
        </p>
      ) : (
        <p className="review-hint">
          {state.step === "error"
            ? state.message
            : state.step === "moving"
              ? "Keep the new tab open until it shows your resumes."
              : "Your resumes are saved in this browser for this address. Move them over once, in a new tab, and Shortlist opens there from then on. Nothing here is deleted."}
        </p>
      )}
    </section>
  );
}

export default MoveBanner;
