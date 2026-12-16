import { useEffect, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import ResumePreview from "./preview/ResumePreview";
import Paper from "./preview/Paper";
import Mark from "../ui/Mark";
import Room from "../ui/room/Room";
import { Icon } from "../ui/icons";
import { applyTint, tintFor } from "../ui/tint";
import { paperFor, pageStyle } from "../resume/paper";
import { decodeShare } from "../resume/share";
import { importResume, loadIndex, saveIndex } from "../resume/library";
import { fontsReady } from "../ui/finish/fonts";
import "../fonts/mona.css";
import "../ui/tokens.css";
import "../ui/glass.css";
import "../ui/room/room.css";
import "../ui/paper.css";
import "./shared.css";

// A resume opened from a share link (#r=...): read-only. The resume came from
// whoever made the link, so it's decoded with size caps and normalised, and
// nothing is stored unless the reader asks for a copy, which is always added
// as a new resume, never written over one.
function SharedView({ payload, onDone }) {
  const [state, setState] = useState({ status: "loading" });
  const [copyError, setCopyError] = useState("");
  const previewRef = useRef(null);
  useEffect(() => {
    let live = true;
    decodeShare(payload).then(
      (shared) => live && setState({ status: "ready", shared }),
      (error) => live && setState({ status: "error", message: error.message })
    );
    return () => {
      live = false;
    };
  }, [payload]);
  const shared = state.shared;
  const person = shared?.resume.info.name.trim();
  const printNow = useReactToPrint({ contentRef: previewRef, documentTitle: person || "Resume", pageStyle: pageStyle(paperFor(shared?.resume).id) });
  const print = async () => {
    await fontsReady();
    return printNow();
  };
  // Ctrl or Cmd+P prints the same way the button does: just the resume, on its paper, with no
  // page padding (the browser's own print would add the page's margins and lose a Letter page's fit).
  useEffect(() => {
    if (state.status !== "ready") return undefined;
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") {
        e.preventDefault();
        print();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const makeCopy = () => {
    try {
      saveIndex(importResume(loadIndex(), shared));
      onDone();
    } catch (error) {
      setCopyError(error.message);
    }
  };

  // The room takes the resume's own colour, as it does in the editor.
  useEffect(() => {
    if (shared) applyTint(tintFor(shared.resume.theme.primary));
  }, [shared]);

  return (
    <div className="shared-view">
      <Room pace={0.5} />
      <header className="shared-bar glass">
        <span className="shared-brand">
          <Mark size={28} />
          <span className="brand-name">Shortlist</span>
        </span>
        <p className="shared-note" role="status">
          {state.status === "loading" && "Opening the shared resume..."}
          {state.status === "error" && state.message}
          {state.status === "ready" && `A shared resume${person ? ` from ${person}` : ""}. You can read it and save it as a PDF. Nothing is stored unless you make a copy.`}
          {state.status === "ready" && shared.dropped > 0 && ` This copy is cut short: ${shared.dropped} ${shared.dropped === 1 ? "item was" : "items were"} too many to show.`}
        </p>
        <div className="shared-actions">
          {state.status === "ready" && (
            <>
              <button type="button" className="shared-btn glass press" onClick={() => print()}>
                <Icon name="save" size={18} />
                Save as PDF
              </button>
              <button type="button" className="shared-btn solid press" onClick={makeCopy}>
                <Icon name="copy" size={18} />
                Make a copy to edit
              </button>
            </>
          )}
          <button type="button" className="shared-link" onClick={onDone}>
            {state.status === "ready" ? "Open my resumes" : "Go to the editor"}
          </button>
        </div>
        {copyError && (
          <p className="shared-error" role="alert">
            {copyError}
          </p>
        )}
      </header>
      {state.status === "ready" && (
        <main className="shared-page stage" aria-label="Shared resume">
          {/* The browser's own Print (Ctrl+P) prints just the resume, on its paper. */}
          <style>{`@media print { @page { size: ${paperFor(shared.resume).css}; } }`}</style>
          <div className="stage-page">
            <Paper onPages={() => {}} paper={paperFor(shared.resume)}>
              <ResumePreview resume={shared.resume} ref={previewRef} />
            </Paper>
          </div>
        </main>
      )}
      <footer className="shared-foot">
        <p>
          Made with Shortlist, a free resume builder. Resumes stay in the browser they were written in. <a href="welcome/">See what it is</a>
        </p>
      </footer>
    </div>
  );
}

export default SharedView;
